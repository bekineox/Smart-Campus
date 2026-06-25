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
    @MessageBody() issueId: string,
    @ConnectedSocket() client: Socket,
  ) {
    client.join(`issue-${issueId}`);
    this.logger.log(`Client ${client.id} joined room issue-${issueId}`);
  }

  @SubscribeMessage('leave-issue-room')
  handleLeaveRoom(
    @MessageBody() issueId: string,
    @ConnectedSocket() client: Socket,
  ) {
    client.leave(`issue-${issueId}`);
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
    this.server.to(`issue-${issueId}`).emit('new-comment', comment);
  }

  broadcastDeletedComment(issueId: string, commentId: string) {
    this.server.to(`issue-${issueId}`).emit('delete-comment', { commentId });
  }
}
