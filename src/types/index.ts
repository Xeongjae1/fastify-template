export interface WebSocketMessage {
  type: "progress" | "complete" | "error" | "connected" | "disconnected";
  toolName?: string;
  serverId?: string;
  data: any;
  timestamp: number;
}

export interface APIResponse<T = any> {
  success: boolean;
  data?: T;
  error?: string;
  timestamp: string;
}
