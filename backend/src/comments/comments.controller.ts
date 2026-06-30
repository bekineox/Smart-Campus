import {
  Controller,
  Get,
  Post,
  Delete,
  Body,
  Param,
  Request,
  UseGuards,
  UsePipes,
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { CommentsService } from './comments.service';
import { CommentsGateway } from './comments.gateway';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { RolesGuard } from '../auth/roles.guard';
import { ZodValidationPipe } from '../common/pipes/zod-validation.pipe';
import { CreateCommentSchema } from '@smart-campus/shared';
import type { CreateCommentDto } from '@smart-campus/shared';
import type { AuthenticatedRequest } from '../common/types/auth.types';
import {
  ApiBearerAuth,
  ApiTags,
  ApiOperation,
  ApiParam,
} from '@nestjs/swagger';

@ApiTags('comments')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard, RolesGuard)
@Controller('api/issues/:issueId/comments')
export class CommentsController {
  constructor(
    private readonly commentsService: CommentsService,
    private readonly commentsGateway: CommentsGateway,
  ) {}

  @Get()
  @ApiOperation({ summary: 'Get all comments for an issue' })
  @ApiParam({ name: 'issueId', description: 'Issue ID' })
  findAll(@Param('issueId') issueId: string) {
    return this.commentsService.findAll(issueId);
  }

  @Post()
  @ApiOperation({ summary: 'Add a comment to an issue' })
  @ApiParam({ name: 'issueId', description: 'Issue ID' })
  async create(
    @Param('issueId') issueId: string,
    @Body(new ZodValidationPipe(CreateCommentSchema)) createCommentDto: CreateCommentDto,
    @Request() req: AuthenticatedRequest,
  ) {
    const isInternal =
      (req.user.role === 'STAFF' || req.user.role === 'ADMIN') &&
      createCommentDto.isInternal === true;

    const comment = await this.commentsService.create(
      issueId,
      req.user.id,
      createCommentDto.content,
<<<<<<< HEAD
      isInternal,
=======
      createCommentDto.imageUrl ?? undefined,
>>>>>>> 883eb5db2722af7262f5399a7ec86128a9f05b3b
    );

    // Broadcast the new comment to all clients in the issue room
    this.commentsGateway.broadcastNewComment(issueId, comment);

    return comment;
  }

  @Delete(':commentId')
  @ApiOperation({ summary: 'Delete a comment' })
  @ApiParam({ name: 'issueId', description: 'Issue ID' })
  @ApiParam({ name: 'commentId', description: 'Comment ID' })
  async remove(
    @Param('issueId') issueId: string,
    @Param('commentId') commentId: string,
    @Request() req: AuthenticatedRequest,
  ) {
    const comment = await this.commentsService.findOne(commentId);
    if (!comment) {
      throw new NotFoundException(`Comment with ID ${commentId} not found`);
    }

    // Only the comment author or an admin can delete
    const isAdmin = req.user.role === 'ADMIN';
    const isAuthor = comment.authorId === req.user.id;
    if (!isAdmin && !isAuthor) {
      throw new ForbiddenException('You can only delete your own comments');
    }

    await this.commentsService.remove(commentId);

    // Broadcast the deletion to all clients in the issue room
    this.commentsGateway.broadcastDeletedComment(issueId, commentId);

    return { message: 'Comment deleted successfully' };
  }
}
