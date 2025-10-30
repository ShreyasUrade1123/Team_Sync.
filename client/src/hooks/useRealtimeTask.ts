import { useEffect } from "react";
import { useSocket } from "@/context/SocketContext";
import { useQueryClient } from "@tanstack/react-query";

export const useRealtimeTask = (projectId?: string, workspaceId?: string) => {
  const { socket, joinProject, leaveProject, joinWorkspace, leaveWorkspace } =
    useSocket();
  const queryClient = useQueryClient();

  useEffect(() => {
    if (!socket) return;

    // Join workspace and project rooms
    if (workspaceId) {
      joinWorkspace(workspaceId);
    }
    if (projectId) {
      joinProject(projectId);
    }

    // Listen for task created
    const handleTaskCreated = (task: any) => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
    };

    // Listen for task updated
    const handleTaskUpdated = (task: any) => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["task", task._id] });
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
    };

    // Listen for task deleted
    const handleTaskDeleted = (data: { taskId: string }) => {
      queryClient.invalidateQueries({ queryKey: ["tasks"] });
      queryClient.invalidateQueries({ queryKey: ["project", projectId] });
    };

    socket.on("task:created", handleTaskCreated);
    socket.on("task:updated", handleTaskUpdated);
    socket.on("task:deleted", handleTaskDeleted);

    // Cleanup
    return () => {
      socket.off("task:created", handleTaskCreated);
      socket.off("task:updated", handleTaskUpdated);
      socket.off("task:deleted", handleTaskDeleted);

      if (projectId) {
        leaveProject(projectId);
      }
      if (workspaceId) {
        leaveWorkspace(workspaceId);
      }
    };
  }, [socket, projectId, workspaceId, joinProject, leaveProject, joinWorkspace, leaveWorkspace, queryClient]);
};
