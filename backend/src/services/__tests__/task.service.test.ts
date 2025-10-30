import mongoose from 'mongoose';
import {
  createTaskService,
  updateTaskService,
  getAllTasksService,
  getTaskByIdService,
  deleteTaskService,
} from '../task.service';
import TaskModel from '../../models/task.model';
import ProjectModel from '../../models/project.model';
import WorkspaceModel from '../../models/workspace.model';
import UserModel from '../../models/user.model';
import MemberModel from '../../models/member.model';
import RoleModel from '../../models/roles-permission.model';
import { TaskPriorityEnum, TaskStatusEnum } from '../../enums/task.enum';
import { Roles } from '../../enums/role.enum';
import { NotFoundException, BadRequestException } from '../../utils/appError';

describe('Task Service', () => {
  let workspace: any;
  let project: any;
  let user: any;
  let memberUser: any;
  let ownerRole: any;

  beforeEach(async () => {
    // Seed roles
    ownerRole = await RoleModel.create({
      name: Roles.OWNER,
      permissions: ['workspace:delete', 'project:create'],
    });

    // Create test user
    user = await UserModel.create({
      name: 'Test User',
      email: 'test@example.com',
      password: 'Password123!',
    });

    // Create another member user
    memberUser = await UserModel.create({
      name: 'Member User',
      email: 'member@example.com',
      password: 'Password123!',
    });

    // Create test workspace
    workspace = await WorkspaceModel.create({
      name: 'Test Workspace',
      owner: user._id,
    });

    // Create members
    await MemberModel.create({
      userId: user._id,
      workspaceId: workspace._id,
      role: ownerRole._id,
    });

    await MemberModel.create({
      userId: memberUser._id,
      workspaceId: workspace._id,
      role: ownerRole._id,
    });

    // Create test project
    project = await ProjectModel.create({
      name: 'Test Project',
      workspace: workspace._id,
      owner: user._id,
      emoji: '📁',
    });
  });

  describe('createTaskService', () => {
    it('should successfully create a task with all fields', async () => {
      const taskData = {
        title: 'Test Task',
        description: 'This is a test task',
        priority: TaskPriorityEnum.HIGH,
        status: TaskStatusEnum.TODO,
        assignedTo: memberUser._id.toString(),
        dueDate: new Date(Date.now() + 86400000).toISOString(), // Tomorrow
      };

      const result = await createTaskService(
        workspace._id.toString(),
        project._id.toString(),
        user._id.toString(),
        taskData
      );

      expect(result.task).toBeTruthy();
      expect(result.task.title).toBe(taskData.title);
      expect(result.task.description).toBe(taskData.description);
      expect(result.task.priority).toBe(taskData.priority);
      expect(result.task.status).toBe(taskData.status);
      expect(result.task.assignedTo?.toString()).toBe(taskData.assignedTo);
      expect(result.task.createdBy.toString()).toBe(user._id.toString());
      expect(result.task.workspace.toString()).toBe(workspace._id.toString());
      expect(result.task.project.toString()).toBe(project._id.toString());
    });

    it('should create task with default priority and status', async () => {
      const taskData = {
        title: 'Simple Task',
        priority: '',
        status: '',
      };

      const result = await createTaskService(
        workspace._id.toString(),
        project._id.toString(),
        user._id.toString(),
        taskData
      );

      expect(result.task.priority).toBe(TaskPriorityEnum.MEDIUM);
      expect(result.task.status).toBe(TaskStatusEnum.TODO);
    });

    it('should throw NotFoundException if project does not exist', async () => {
      const fakeProjectId = new mongoose.Types.ObjectId().toString();
      const taskData = {
        title: 'Task',
        priority: TaskPriorityEnum.LOW,
        status: TaskStatusEnum.TODO,
      };

      await expect(
        createTaskService(workspace._id.toString(), fakeProjectId, user._id.toString(), taskData)
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if project does not belong to workspace', async () => {
      // Create another workspace
      const otherWorkspace = await WorkspaceModel.create({
        name: 'Other Workspace',
        owner: user._id,
      });

      const taskData = {
        title: 'Task',
        priority: TaskPriorityEnum.LOW,
        status: TaskStatusEnum.TODO,
      };

      await expect(
        createTaskService(otherWorkspace._id.toString(), project._id.toString(), user._id.toString(), taskData)
      ).rejects.toThrow('Project not found or does not belong to this workspace');
    });

    it('should throw error if assignedTo user is not a member of workspace', async () => {
      const nonMemberUser = await UserModel.create({
        name: 'Non Member',
        email: 'nonmember@example.com',
        password: 'Password123!',
      });

      const taskData = {
        title: 'Task',
        priority: TaskPriorityEnum.LOW,
        status: TaskStatusEnum.TODO,
        assignedTo: nonMemberUser._id.toString(),
      };

      await expect(
        createTaskService(workspace._id.toString(), project._id.toString(), user._id.toString(), taskData)
      ).rejects.toThrow('Assigned user is not a member of this workspace');
    });

    it('should create task without assignedTo', async () => {
      const taskData = {
        title: 'Unassigned Task',
        priority: TaskPriorityEnum.MEDIUM,
        status: TaskStatusEnum.TODO,
      };

      const result = await createTaskService(
        workspace._id.toString(),
        project._id.toString(),
        user._id.toString(),
        taskData
      );

      expect(result.task.assignedTo).toBeUndefined();
    });
  });

  describe('updateTaskService', () => {
    let task: any;

    beforeEach(async () => {
      task = await TaskModel.create({
        title: 'Original Task',
        description: 'Original description',
        priority: TaskPriorityEnum.LOW,
        status: TaskStatusEnum.TODO,
        workspace: workspace._id,
        project: project._id,
        createdBy: user._id,
      });
    });

    it('should successfully update a task', async () => {
      const updateData = {
        title: 'Updated Task',
        description: 'Updated description',
        priority: TaskPriorityEnum.HIGH,
        status: TaskStatusEnum.IN_PROGRESS,
        assignedTo: memberUser._id.toString(),
        dueDate: new Date().toISOString(),
      };

      const result = await updateTaskService(
        workspace._id.toString(),
        project._id.toString(),
        task._id.toString(),
        updateData
      );

      expect(result.updatedTask).toBeTruthy();
      expect(result.updatedTask.title).toBe(updateData.title);
      expect(result.updatedTask.description).toBe(updateData.description);
      expect(result.updatedTask.priority).toBe(updateData.priority);
      expect(result.updatedTask.status).toBe(updateData.status);
    });

    it('should throw NotFoundException if project does not exist', async () => {
      const fakeProjectId = new mongoose.Types.ObjectId().toString();

      await expect(
        updateTaskService(workspace._id.toString(), fakeProjectId, task._id.toString(), {
          title: 'Updated',
          priority: TaskPriorityEnum.HIGH,
          status: TaskStatusEnum.DONE,
        })
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if task does not exist', async () => {
      const fakeTaskId = new mongoose.Types.ObjectId().toString();

      await expect(
        updateTaskService(workspace._id.toString(), project._id.toString(), fakeTaskId, {
          title: 'Updated',
          priority: TaskPriorityEnum.HIGH,
          status: TaskStatusEnum.DONE,
        })
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if task does not belong to project', async () => {
      const otherProject = await ProjectModel.create({
        name: 'Other Project',
        workspace: workspace._id,
        owner: user._id,
      });

      await expect(
        updateTaskService(workspace._id.toString(), otherProject._id.toString(), task._id.toString(), {
          title: 'Updated',
          priority: TaskPriorityEnum.HIGH,
          status: TaskStatusEnum.DONE,
        })
      ).rejects.toThrow('Task not found or does not belong to this project');
    });
  });

  describe('getAllTasksService', () => {
    beforeEach(async () => {
      // Create multiple tasks with different properties
      await TaskModel.create([
        {
          title: 'High Priority Task',
          priority: TaskPriorityEnum.HIGH,
          status: TaskStatusEnum.TODO,
          workspace: workspace._id,
          project: project._id,
          createdBy: user._id,
          assignedTo: memberUser._id,
        },
        {
          title: 'Medium Priority Task',
          priority: TaskPriorityEnum.MEDIUM,
          status: TaskStatusEnum.IN_PROGRESS,
          workspace: workspace._id,
          project: project._id,
          createdBy: user._id,
        },
        {
          title: 'Low Priority Task',
          priority: TaskPriorityEnum.LOW,
          status: TaskStatusEnum.DONE,
          workspace: workspace._id,
          project: project._id,
          createdBy: user._id,
        },
        {
          title: 'Search Test Task',
          priority: TaskPriorityEnum.HIGH,
          status: TaskStatusEnum.TODO,
          workspace: workspace._id,
          project: project._id,
          createdBy: user._id,
        },
      ]);
    });

    it('should get all tasks with pagination', async () => {
      const result = await getAllTasksService(
        workspace._id.toString(),
        {},
        { pageSize: 10, pageNumber: 1 }
      );

      expect(result.tasks).toHaveLength(4);
      expect(result.pagination.totalCount).toBe(4);
      expect(result.pagination.totalPages).toBe(1);
    });

    it('should filter tasks by status', async () => {
      const result = await getAllTasksService(
        workspace._id.toString(),
        { status: [TaskStatusEnum.TODO] },
        { pageSize: 10, pageNumber: 1 }
      );

      expect(result.tasks.length).toBe(2);
      result.tasks.forEach((task) => {
        expect(task.status).toBe(TaskStatusEnum.TODO);
      });
    });

    it('should filter tasks by priority', async () => {
      const result = await getAllTasksService(
        workspace._id.toString(),
        { priority: [TaskPriorityEnum.HIGH] },
        { pageSize: 10, pageNumber: 1 }
      );

      expect(result.tasks.length).toBe(2);
      result.tasks.forEach((task) => {
        expect(task.priority).toBe(TaskPriorityEnum.HIGH);
      });
    });

    it('should filter tasks by assignedTo', async () => {
      const result = await getAllTasksService(
        workspace._id.toString(),
        { assignedTo: [memberUser._id.toString()] },
        { pageSize: 10, pageNumber: 1 }
      );

      expect(result.tasks.length).toBe(1);
      expect(result.tasks[0].assignedTo.toString()).toBe(memberUser._id.toString());
    });

    it('should search tasks by keyword', async () => {
      const result = await getAllTasksService(
        workspace._id.toString(),
        { keyword: 'Search' },
        { pageSize: 10, pageNumber: 1 }
      );

      expect(result.tasks.length).toBe(1);
      expect(result.tasks[0].title).toContain('Search');
    });

    it('should filter tasks by project', async () => {
      const result = await getAllTasksService(
        workspace._id.toString(),
        { projectId: project._id.toString() },
        { pageSize: 10, pageNumber: 1 }
      );

      expect(result.tasks.length).toBeGreaterThan(0);
      result.tasks.forEach((task) => {
        expect(task.project.toString()).toBe(project._id.toString());
      });
    });

    it('should handle pagination correctly', async () => {
      const page1 = await getAllTasksService(
        workspace._id.toString(),
        {},
        { pageSize: 2, pageNumber: 1 }
      );

      const page2 = await getAllTasksService(
        workspace._id.toString(),
        {},
        { pageSize: 2, pageNumber: 2 }
      );

      expect(page1.tasks).toHaveLength(2);
      expect(page2.tasks).toHaveLength(2);
      expect(page1.pagination.totalPages).toBe(2);
      expect(page1.tasks[0]._id).not.toEqual(page2.tasks[0]._id);
    });
  });

  describe('getTaskByIdService', () => {
    let task: any;

    beforeEach(async () => {
      task = await TaskModel.create({
        title: 'Test Task',
        priority: TaskPriorityEnum.MEDIUM,
        status: TaskStatusEnum.TODO,
        workspace: workspace._id,
        project: project._id,
        createdBy: user._id,
        assignedTo: memberUser._id,
      });
    });

    it('should get task by ID successfully', async () => {
      const result = await getTaskByIdService(
        workspace._id.toString(),
        project._id.toString(),
        task._id.toString()
      );

      expect(result).toBeTruthy();
      expect(result._id.toString()).toBe(task._id.toString());
      expect(result.title).toBe('Test Task');
    });

    it('should throw NotFoundException if task does not exist', async () => {
      const fakeTaskId = new mongoose.Types.ObjectId().toString();

      await expect(
        getTaskByIdService(workspace._id.toString(), project._id.toString(), fakeTaskId)
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if project does not exist', async () => {
      const fakeProjectId = new mongoose.Types.ObjectId().toString();

      await expect(
        getTaskByIdService(workspace._id.toString(), fakeProjectId, task._id.toString())
      ).rejects.toThrow(NotFoundException);
    });
  });

  describe('deleteTaskService', () => {
    let task: any;

    beforeEach(async () => {
      task = await TaskModel.create({
        title: 'Task to Delete',
        priority: TaskPriorityEnum.LOW,
        status: TaskStatusEnum.TODO,
        workspace: workspace._id,
        project: project._id,
        createdBy: user._id,
      });
    });

    it('should delete task successfully', async () => {
      await deleteTaskService(workspace._id.toString(), task._id.toString());

      const deletedTask = await TaskModel.findById(task._id);
      expect(deletedTask).toBeNull();
    });

    it('should throw NotFoundException if task does not exist', async () => {
      const fakeTaskId = new mongoose.Types.ObjectId().toString();

      await expect(
        deleteTaskService(workspace._id.toString(), fakeTaskId)
      ).rejects.toThrow(NotFoundException);
    });

    it('should throw NotFoundException if task does not belong to workspace', async () => {
      const otherWorkspace = await WorkspaceModel.create({
        name: 'Other Workspace',
        owner: user._id,
      });

      await expect(
        deleteTaskService(otherWorkspace._id.toString(), task._id.toString())
      ).rejects.toThrow('Task not found or does not belong to the specified workspace');
    });
  });
});
