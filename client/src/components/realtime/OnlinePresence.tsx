import { useSocket } from "@/context/SocketContext";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "@/components/ui/tooltip";

export const OnlinePresence = () => {
  const { onlineUsers, isConnected } = useSocket();

  if (!isConnected || onlineUsers.length === 0) {
    return null;
  }

  return (
    <div className="flex items-center gap-2 px-4 py-2 border-b">
      <div className="flex items-center gap-1">
        <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse" />
        <span className="text-sm text-muted-foreground">
          {onlineUsers.length} online
        </span>
      </div>
      <div className="flex -space-x-2">
        <TooltipProvider>
          {onlineUsers.slice(0, 5).map((user) => (
            <Tooltip key={user.userId}>
              <TooltipTrigger>
                <Avatar className="w-8 h-8 border-2 border-background">
                  <AvatarFallback className="text-xs bg-primary/10">
                    {user.name
                      ?.split(" ")
                      .map((n) => n[0])
                      .join("")
                      .toUpperCase() || user.email[0].toUpperCase()}
                  </AvatarFallback>
                </Avatar>
              </TooltipTrigger>
              <TooltipContent>
                <p>{user.name || user.email}</p>
              </TooltipContent>
            </Tooltip>
          ))}
        </TooltipProvider>
        {onlineUsers.length > 5 && (
          <Avatar className="w-8 h-8 border-2 border-background">
            <AvatarFallback className="text-xs bg-primary/10">
              +{onlineUsers.length - 5}
            </AvatarFallback>
          </Avatar>
        )}
      </div>
    </div>
  );
};

export const OnlineIndicator = ({ userId }: { userId: string }) => {
  const { onlineUsers } = useSocket();
  const isOnline = onlineUsers.some((user) => user.userId === userId);

  if (!isOnline) return null;

  return (
    <div className="absolute bottom-0 right-0 w-3 h-3 bg-green-500 rounded-full border-2 border-background" />
  );
};
