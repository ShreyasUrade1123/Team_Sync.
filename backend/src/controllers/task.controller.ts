import { Request, Response } from "express";
import { asyncHandler } from "../middlewares/asyncHandler.middleware";
import {
  createTaskSchema,
  taskIdSchema,
  updateTaskSchema,
} from "../validation/task.validation";
import { projectIdSchema } from "../validation/project.validation";
import { workspaceIdSchema } from "../validation/workspace.validation";
import { Permissions } from "../enums/role.enum";
import { getMemberRoleInWorkspace } from "../services/member.service";
import { roleGuard } from "../utils/roleGuard";
import {
  createTaskService,
  deleteTaskService,
  getAllTasksService,
  getTaskByIdService,
  updateTaskService,
} from "../services/task.service";
import { HTTPSTATUS } from "../config/http.config";
import {
  emitTaskCreate,
  emitTaskUpdate,
  emitTaskDelete,
  emitNotification,
} from "../config/socket.config";
import TaskModel from "../models/task.model";
import { NotFoundException, UnauthorizedException } from "../utils/appError";

export const createTaskController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;

    const body = createTaskSchema.parse(req.body);
    const projectId = projectIdSchema.parse(req.params.projectId);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.CREATE_TASK]);

    const { task } = await createTaskService(
      workspaceId,
      projectId,
      userId,
      body
    );

    // Emit real-time event for task creation
    emitTaskCreate(projectId, workspaceId, task);

    // Send notification to assigned user if task is assigned
    if (task.assignedTo && task.assignedTo.toString() !== userId.toString()) {
      emitNotification(task.assignedTo.toString(), {
        type: "task_assigned",
        message: `You have been assigned to task: ${task.title}`,
        taskId: task._id,
        projectId: projectId,
        createdAt: new Date(),
      });
    }

    return res.status(HTTPSTATUS.OK).json({
      message: "Task created successfully",
      task,
    });
  }
);

export const updateTaskController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;

    const body = updateTaskSchema.parse(req.body);

    const taskId = taskIdSchema.parse(req.params.id);
    const projectId = projectIdSchema.parse(req.params.projectId);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.EDIT_TASK]);

    // Get the old task to check for assignment changes
    const oldTask = await getTaskByIdService(workspaceId, projectId, taskId);

    const { updatedTask } = await updateTaskService(
      workspaceId,
      projectId,
      taskId,
      body
    );

    // Emit real-time event for task update
    emitTaskUpdate(projectId, workspaceId, updatedTask);

    // Send notification if task was reassigned
    if (
      body.assignedTo &&
      oldTask.assignedTo?.toString() !== body.assignedTo &&
      body.assignedTo !== userId.toString()
    ) {
      emitNotification(body.assignedTo, {
        type: "task_assigned",
        message: `You have been assigned to task: ${updatedTask.title}`,
        taskId: updatedTask._id,
        projectId: projectId,
        createdAt: new Date(),
      });
    }

    // Send notification if task status changed
    if (body.status && body.status !== oldTask.status) {
      if (oldTask.createdBy?.toString() !== userId.toString()) {
        emitNotification(oldTask.createdBy.toString(), {
          type: "task_status_changed",
          message: `Task "${updatedTask.title}" status changed to ${body.status}`,
          taskId: updatedTask._id,
          projectId: projectId,
          createdAt: new Date(),
        });
      }
    }

    return res.status(HTTPSTATUS.OK).json({
      message: "Task updated successfully",
      task: updatedTask,
    });
  }
);

export const getAllTasksController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;

    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const filters = {
      projectId: req.query.projectId as string | undefined,
      status: req.query.status
        ? (req.query.status as string)?.split(",")
        : undefined,
      priority: req.query.priority
        ? (req.query.priority as string)?.split(",")
        : undefined,
      assignedTo: req.query.assignedTo
        ? (req.query.assignedTo as string)?.split(",")
        : undefined,
      keyword: req.query.keyword as string | undefined,
      dueDate: req.query.dueDate as string | undefined,
    };

    const pagination = {
      pageSize: parseInt(req.query.pageSize as string) || 10,
      pageNumber: parseInt(req.query.pageNumber as string) || 1,
    };

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const result = await getAllTasksService(workspaceId, filters, pagination);

    return res.status(HTTPSTATUS.OK).json({
      message: "All tasks fetched successfully",
      ...result,
    });
  }
);

export const getTaskByIdController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;

    const taskId = taskIdSchema.parse(req.params.id);
    const projectId = projectIdSchema.parse(req.params.projectId);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);
    roleGuard(role, [Permissions.VIEW_ONLY]);

    const task = await getTaskByIdService(workspaceId, projectId, taskId);

    return res.status(HTTPSTATUS.OK).json({
      message: "Task fetched successfully",
      task,
    });
  }
);

export const deleteTaskController = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = req.user?._id;

    const taskId = taskIdSchema.parse(req.params.id);
    const workspaceId = workspaceIdSchema.parse(req.params.workspaceId);

    const { role } = await getMemberRoleInWorkspace(userId, workspaceId);

    // Fetch the task to check ownership and get projectId for socket event
    const task = await TaskModel.findOne({
      _id: taskId,
      workspace: workspaceId,
    });

    if (!task) {
      throw new NotFoundException("Task not found in this workspace");
    }

    // Authorization logic:
    // - OWNER and ADMIN can delete any task (have DELETE_TASK permission)
    // - MEMBER can only delete tasks they created
    const hasDeletePermission = role === "OWNER" || role === "ADMIN";
    const isTaskOwner = task.createdBy?.toString() === userId.toString();

    if (!hasDeletePermission && !isTaskOwner) {
      throw new UnauthorizedException(
        "You can only delete tasks that you created"
      );
    }

    const projectId = task.project.toString();

    await deleteTaskService(workspaceId, taskId);

    // Emit real-time event for task deletion
    emitTaskDelete(projectId, workspaceId, taskId);

    return res.status(HTTPSTATUS.OK).json({
      message: "Task deleted successfully",
    });
  }
);
