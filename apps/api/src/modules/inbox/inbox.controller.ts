import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from "@nestjs/common";
import type { AuthenticatedRequest } from "../auth/session.guard";
import { SessionGuard } from "../auth/session.guard";
import { InboxService } from "./inbox.service";
import { AssigneeDto, ConversationStatusDto, ReplyDto } from "./reply.dto";
import { InternalNoteDto, ReplyTemplateDto } from "./inbox.dto";

@Controller("inbox")
@UseGuards(SessionGuard)
export class InboxController {
  constructor(private readonly inbox: InboxService) {}

  @Get("conversations")
  list(@Req() request: AuthenticatedRequest) { return this.inbox.list(request.auth); }

  @Get("agents")
  listAgents(@Req() request: AuthenticatedRequest) { return this.inbox.listAgents(request.auth); }

  @Get("templates")
  templates(@Req() request: AuthenticatedRequest) { return this.inbox.templates(request.auth); }

  @Post("templates")
  createTemplate(@Req() request: AuthenticatedRequest, @Body() body: ReplyTemplateDto) { return this.inbox.createTemplate(request.auth, body); }

  @Post("conversations/:conversationId/notes")
  addNote(@Req() request: AuthenticatedRequest, @Param("conversationId") conversationId: string, @Body() body: InternalNoteDto) { return this.inbox.addNote(request.auth, conversationId, body); }

  @Patch("conversations/:conversationId/read")
  markRead(@Req() request: AuthenticatedRequest, @Param("conversationId") conversationId: string) { return this.inbox.markRead(request.auth, conversationId); }

  @Post("conversations/:conversationId/replies")
  reply(@Req() request: AuthenticatedRequest, @Param("conversationId") conversationId: string, @Body() body: ReplyDto) { return this.inbox.reply(request.auth, conversationId, body); }

  @Patch("conversations/:conversationId/status")
  setStatus(@Req() request: AuthenticatedRequest, @Param("conversationId") conversationId: string, @Body() body: ConversationStatusDto) { return this.inbox.setStatus(request.auth, conversationId, body); }

  @Patch("conversations/:conversationId/assignee")
  assign(@Req() request: AuthenticatedRequest, @Param("conversationId") conversationId: string, @Body() body: AssigneeDto) { return this.inbox.assign(request.auth, conversationId, body); }
}
