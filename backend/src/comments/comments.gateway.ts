import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
} from '@nestjs/websockets';
import type { OnGatewayConnection, OnGatewayDisconnect } from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';

@WebSocketGateway({
  cors: {
    origin: process.env.FRONTEND_URL || true,
    credentials: true,
  },
  namespace: '/comments',
})
export class CommentsGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private logger: Logger = new Logger('CommentsGateway');

  handleConnection(client: Socket) {
    this.logger.log(`Client connected: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected: ${client.id}`);
  }

  @SubscribeMessage('join-issue-room')
  handleJoinRoom(
    @MessageBody() payload: any,
    @ConnectedSocket() client: Socket,
  ) {
    // payload can be string (legacy) or object { issueId, role }
    const issueId = typeof payload === 'string' ? payload : payload.issueId;
    const role = typeof payload === 'string' ? 'STUDENT' : payload.role;

    client.join(`issue-${issueId}`);
    if (role === 'STAFF' || role === 'ADMIN') {
      client.join(`issue-${issueId}-internal`);
    }
    
    this.logger.log(`Client ${client.id} joined room issue-${issueId} (role: ${role})`);
  }

  @SubscribeMessage('leave-issue-room')
  handleLeaveRoom(
    @MessageBody() payload: any,
    @ConnectedSocket() client: Socket,
  ) {
    const issueId = typeof payload === 'string' ? payload : payload.issueId;
    client.leave(`issue-${issueId}`);
    client.leave(`issue-${issueId}-internal`);
    this.logger.log(`Client ${client.id} left room issue-${issueId}`);
  }

  @SubscribeMessage('typing-start')
  handleTypingStart(
    @MessageBody() data: { issueId: string; userId: string; userName: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.to(`issue-${data.issueId}`).emit('typing-start', {
      userId: data.userId,
      userName: data.userName,
    });
  }

  @SubscribeMessage('typing-stop')
  handleTypingStop(
    @MessageBody() data: { issueId: string; userId: string },
    @ConnectedSocket() client: Socket,
  ) {
    client.to(`issue-${data.issueId}`).emit('typing-stop', {
      userId: data.userId,
    });
  }

  broadcastNewComment(issueId: string, comment: any) {
    if (comment.isInternal) {
      this.server.to(`issue-${issueId}-internal`).emit('new-comment', comment);
    } else {
      this.server.to(`issue-${issueId}`).emit('new-comment', comment);
    }
  }

  broadcastDeletedComment(issueId: string, commentId: string) {
    // Delete event should go to everyone since we filter out internal comments on fetch anyway
    // but just in case, we can emit to both rooms (or the main room which everyone is in)
    this.server.to(`issue-${issueId}`).emit('delete-comment', { commentId });
  }
}
