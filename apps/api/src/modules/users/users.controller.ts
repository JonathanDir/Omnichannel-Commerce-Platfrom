import { Body, Controller, Get, Param, Patch, Post, Req, UseGuards } from "@nestjs/common";
import type { AuthenticatedRequest } from "../auth/session.guard";
import { SessionGuard } from "../auth/session.guard";
import { CreateUserDto, SetUserActiveDto } from "./user.dto";
import { UsersService } from "./users.service";

@Controller("users")
@UseGuards(SessionGuard)
export class UsersController {
  constructor(private readonly users: UsersService) {}

  @Get()
  list(@Req() request: AuthenticatedRequest) { return this.users.list(request.auth); }

  @Post()
  create(@Req() request: AuthenticatedRequest, @Body() body: CreateUserDto) { return this.users.create(request.auth, body); }

  @Patch(":userId/active")
  setActive(@Req() request: AuthenticatedRequest, @Param("userId") userId: string, @Body() body: SetUserActiveDto) { return this.users.setActive(request.auth, userId, body); }
}
