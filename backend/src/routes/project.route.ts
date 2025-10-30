import { Router } from "express";
import {
  createProjectController,
  deleteProjectController,
  getAllProjectsInWorkspaceController,
  getProjectAnalyticsController,
  getProjectByIdAndWorkspaceIdController,
  updateProjectController,
} from "../controllers/project.controller";

const projectRoutes = Router();

/**
 * @swagger
 * /project/workspace/{workspaceId}/create:
 *   post:
 *     summary: Create a new project
 *     description: Create a new project within a workspace
 *     tags: [Projects]
 *     security:
 *       - CookieAuth: []
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: workspaceId
 *         required: true
 *         schema:
 *           type: string
 *         description: Workspace ID
 *         example: 507f1f77bcf86cd799439012
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *             properties:
 *               name:
 *                 type: string
 *                 description: Project name
 *                 example: Website Redesign
 *               description:
 *                 type: string
 *                 description: Project description
 *                 example: Complete redesign of company website
 *               emoji:
 *                 type: string
 *                 description: Project emoji icon
 *                 example: 🚀
 *     responses:
 *       201:
 *         description: Project created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Project created successfully
 *                 project:
 *                   $ref: '#/components/schemas/Project'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
projectRoutes.post("/workspace/:workspaceId/create", createProjectController);

/**
 * @swagger
 * /project/{id}/workspace/{workspaceId}/update:
 *   put:
 *     summary: Update project details
 *     description: Update project name, description, or emoji. Requires workspace membership.
 *     tags: [Projects]
 *     security:
 *       - CookieAuth: []
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Project ID
 *         example: 507f1f77bcf86cd799439013
 *       - in: path
 *         name: workspaceId
 *         required: true
 *         schema:
 *           type: string
 *         description: Workspace ID
 *         example: 507f1f77bcf86cd799439012
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             properties:
 *               name:
 *                 type: string
 *                 description: Updated project name
 *                 example: Updated Project Name
 *               description:
 *                 type: string
 *                 description: Updated project description
 *                 example: Updated description
 *               emoji:
 *                 type: string
 *                 description: Updated project emoji
 *                 example: 🎨
 *     responses:
 *       200:
 *         description: Project updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Project updated successfully
 *                 project:
 *                   $ref: '#/components/schemas/Project'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
projectRoutes.put(
  "/:id/workspace/:workspaceId/update",
  updateProjectController
);

/**
 * @swagger
 * /project/{id}/workspace/{workspaceId}/delete:
 *   delete:
 *     summary: Delete project
 *     description: Permanently delete a project and all associated tasks. Requires project ownership or admin role.
 *     tags: [Projects]
 *     security:
 *       - CookieAuth: []
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Project ID
 *         example: 507f1f77bcf86cd799439013
 *       - in: path
 *         name: workspaceId
 *         required: true
 *         schema:
 *           type: string
 *         description: Workspace ID
 *         example: 507f1f77bcf86cd799439012
 *     responses:
 *       200:
 *         description: Project deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Project deleted successfully
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
projectRoutes.delete(
  "/:id/workspace/:workspaceId/delete",
  deleteProjectController
);

/**
 * @swagger
 * /project/workspace/{workspaceId}/all:
 *   get:
 *     summary: Get all projects in workspace
 *     description: Retrieve all projects within a specific workspace
 *     tags: [Projects]
 *     security:
 *       - CookieAuth: []
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: workspaceId
 *         required: true
 *         schema:
 *           type: string
 *         description: Workspace ID
 *         example: 507f1f77bcf86cd799439012
 *     responses:
 *       200:
 *         description: Projects retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 projects:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Project'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
projectRoutes.get(
  "/workspace/:workspaceId/all",
  getAllProjectsInWorkspaceController
);

/**
 * @swagger
 * /project/{id}/workspace/{workspaceId}/analytics:
 *   get:
 *     summary: Get project analytics
 *     description: Retrieve analytics data for a project including task statistics, progress metrics, and team performance
 *     tags: [Projects]
 *     security:
 *       - CookieAuth: []
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Project ID
 *         example: 507f1f77bcf86cd799439013
 *       - in: path
 *         name: workspaceId
 *         required: true
 *         schema:
 *           type: string
 *         description: Workspace ID
 *         example: 507f1f77bcf86cd799439012
 *     responses:
 *       200:
 *         description: Analytics retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 totalTasks:
 *                   type: number
 *                   example: 25
 *                 completedTasks:
 *                   type: number
 *                   example: 15
 *                 inProgressTasks:
 *                   type: number
 *                   example: 8
 *                 todoTasks:
 *                   type: number
 *                   example: 2
 *                 completionPercentage:
 *                   type: number
 *                   example: 60
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
projectRoutes.get(
  "/:id/workspace/:workspaceId/analytics",
  getProjectAnalyticsController
);

/**
 * @swagger
 * /project/{id}/workspace/{workspaceId}:
 *   get:
 *     summary: Get project by ID
 *     description: Retrieve detailed information about a specific project
 *     tags: [Projects]
 *     security:
 *       - CookieAuth: []
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Project ID
 *         example: 507f1f77bcf86cd799439013
 *       - in: path
 *         name: workspaceId
 *         required: true
 *         schema:
 *           type: string
 *         description: Workspace ID
 *         example: 507f1f77bcf86cd799439012
 *     responses:
 *       200:
 *         description: Project retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Project'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
projectRoutes.get(
  "/:id/workspace/:workspaceId",
  getProjectByIdAndWorkspaceIdController
);

export default projectRoutes;
