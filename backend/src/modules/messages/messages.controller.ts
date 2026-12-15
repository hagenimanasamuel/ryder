import {
  Authorized,
  Body,
  CurrentUser,
  Get,
  JsonController,
  Param,
  Post,
  QueryParams,
} from 'routing-controllers';
import type { AuthenticatedUser } from '../../middlewares/auth.middleware.js';
import { created } from '../../utils/apiResponse.js';
import { messageService } from './messages.service.js';
import { CreateMessageDto, ThreadQueryDto, UnderstandMessageDto } from './messages.dto.js';

@JsonController('/messages')
@Authorized()
export class MessagesController {
  @Get('/threads')
  async listThreads(@CurrentUser() user: AuthenticatedUser) {
    const threads = await messageService.listThreads(user.id);
    return { threads };
  }

  @Get('/unread-count')
  async unreadCount(@CurrentUser() user: AuthenticatedUser) {
    return messageService.countUnread(user.id);
  }

  @Get('/thread')
  async getThread(@CurrentUser() user: AuthenticatedUser, @QueryParams({ type: ThreadQueryDto }) query: ThreadQueryDto) {
    const messages = await messageService.getThread(query.journeyId, user.id, query.peerUserId);
    return { messages };
  }

  @Post('/')
  async send(@CurrentUser() user: AuthenticatedUser, @Body({ validate: true, type: CreateMessageDto }) body: CreateMessageDto) {
    const message = await messageService.sendMessage({
      journeyId: body.journeyId,
      bookingId: body.bookingId,
      senderId: user.id,
      recipientId: body.recipientId,
      body: body.body,
      sourceLocale: body.sourceLocale,
    });
    return created({ message });
  }

  @Post('/:id/understand')
  async understand(
    @CurrentUser() user: AuthenticatedUser,
    @Param('id') id: string,
    @Body({ validate: true, type: UnderstandMessageDto }) body: UnderstandMessageDto
  ) {
    const translation = await messageService.understandMessage(
      id,
      user.id,
      user.role,
      body.targetLocale
    );
    return { translation };
  }
}
