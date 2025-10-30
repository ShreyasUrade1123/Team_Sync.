import { Router } from "express";
import {
  changeWorkspaceMemberRoleController,
  createWorkspaceController,
  deleteWorkspaceByIdController,
  getAllWorkspacesUserIsMemberController,
  getWorkspaceAnalyticsController,
  getWorkspaceByIdController,
  getWorkspaceMembersController,
  updateWorkspaceByIdController,
} from "../controllers/workspace.controller";

const workspaceRoutes = Router();

/**
 * @swagger
 * /workspace/create/new:
 *   post:
 *     summary: Create a new workspace
 *     description: Create a new workspace with the authenticated user as owner
 *     tags: [Workspaces]
 *     security:
 *       - CookieAuth: []
 *       - BearerAuth: []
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
 *                 description: Workspace name
 *                 example: Engineering Team
 *               description:
 *                 type: string
 *                 description: Workspace description
 *                 example: Main workspace for engineering projects
 *     responses:
 *       201:
 *         description: Workspace created successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Workspace created successfully
 *                 workspace:
 *                   $ref: '#/components/schemas/Workspace'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
workspaceRoutes.post("/create/new", createWorkspaceController);

/**
 * @swagger
 * /workspace/update/{id}:
 *   put:
 *     summary: Update workspace details
 *     description: Update workspace name and/or description. Requires OWNER or ADMIN role.
 *     tags: [Workspaces]
 *     security:
 *       - CookieAuth: []
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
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
 *                 description: New workspace name
 *                 example: Updated Workspace Name
 *               description:
 *                 type: string
 *                 description: New workspace description
 *                 example: Updated description
 *     responses:
 *       200:
 *         description: Workspace updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Workspace updated successfully
 *                 workspace:
 *                   $ref: '#/components/schemas/Workspace'
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
workspaceRoutes.put("/update/:id", updateWorkspaceByIdController);

/**
 * @swagger
 * /workspace/change/member/role/{id}:
 *   put:
 *     summary: Change workspace member role
 *     description: Update a member's role within the workspace. Requires OWNER role.
 *     tags: [Workspaces]
 *     security:
 *       - CookieAuth: []
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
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
 *               - userId
 *               - role
 *             properties:
 *               userId:
 *                 type: string
 *                 description: User ID of the member
 *                 example: 507f1f77bcf86cd799439011
 *               role:
 *                 type: string
 *                 enum: [OWNER, ADMIN, MEMBER]
 *                 description: New role for the member
 *                 example: ADMIN
 *     responses:
 *       200:
 *         description: Member role updated successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Member role updated successfully
 *       400:
 *         $ref: '#/components/responses/BadRequest'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
workspaceRoutes.put(
  "/change/member/role/:id",
  changeWorkspaceMemberRoleController
);

/**
 * @swagger
 * /workspace/delete/{id}:
 *   delete:
 *     summary: Delete workspace
 *     description: Permanently delete a workspace and all associated data. Requires OWNER role.
 *     tags: [Workspaces]
 *     security:
 *       - CookieAuth: []
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Workspace ID
 *         example: 507f1f77bcf86cd799439012
 *     responses:
 *       200:
 *         description: Workspace deleted successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 message:
 *                   type: string
 *                   example: Workspace deleted successfully
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       403:
 *         description: Insufficient permissions
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
workspaceRoutes.delete("/delete/:id", deleteWorkspaceByIdController);

/**
 * @swagger
 * /workspace/all:
 *   get:
 *     summary: Get all workspaces for current user
 *     description: Retrieve all workspaces where the authenticated user is a member
 *     tags: [Workspaces]
 *     security:
 *       - CookieAuth: []
 *       - BearerAuth: []
 *     responses:
 *       200:
 *         description: List of workspaces retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 workspaces:
 *                   type: array
 *                   items:
 *                     $ref: '#/components/schemas/Workspace'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 */
workspaceRoutes.get("/all", getAllWorkspacesUserIsMemberController);

/**
 * @swagger
 * /workspace/members/{id}:
 *   get:
 *     summary: Get workspace members
 *     description: Retrieve all members of a specific workspace with their roles
 *     tags: [Workspaces]
 *     security:
 *       - CookieAuth: []
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Workspace ID
 *         example: 507f1f77bcf86cd799439012
 *     responses:
 *       200:
 *         description: Members list retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 members:
 *                   type: array
 *                   items:
 *                     type: object
 *                     properties:
 *                       user:
 *                         $ref: '#/components/schemas/User'
 *                       role:
 *                         type: string
 *                         enum: [OWNER, ADMIN, MEMBER]
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
workspaceRoutes.get("/members/:id", getWorkspaceMembersController);

/**
 * @swagger
 * /workspace/analytics/{id}:
 *   get:
 *     summary: Get workspace analytics
 *     description: Retrieve analytics data for a workspace including task statistics, member counts, and project metrics
 *     tags: [Workspaces]
 *     security:
 *       - CookieAuth: []
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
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
 *                 totalProjects:
 *                   type: number
 *                   example: 5
 *                 totalTasks:
 *                   type: number
 *                   example: 42
 *                 completedTasks:
 *                   type: number
 *                   example: 28
 *                 totalMembers:
 *                   type: number
 *                   example: 8
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
workspaceRoutes.get("/analytics/:id", getWorkspaceAnalyticsController);

/**
 * @swagger
 * /workspace/{id}:
 *   get:
 *     summary: Get workspace by ID
 *     description: Retrieve detailed information about a specific workspace
 *     tags: [Workspaces]
 *     security:
 *       - CookieAuth: []
 *       - BearerAuth: []
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: Workspace ID
 *         example: 507f1f77bcf86cd799439012
 *     responses:
 *       200:
 *         description: Workspace retrieved successfully
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Workspace'
 *       401:
 *         $ref: '#/components/responses/Unauthorized'
 *       404:
 *         $ref: '#/components/responses/NotFound'
 */
workspaceRoutes.get("/:id", getWorkspaceByIdController);

export default workspaceRoutes;
