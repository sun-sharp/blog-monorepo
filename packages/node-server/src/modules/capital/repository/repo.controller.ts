import { Body, Controller, Delete, Get, HttpException, HttpStatus, Param, Post, Put, Query, Req, UseGuards } from '@nestjs/common';
import { RepositoryService } from './repository.service';
import { GitService } from './git.service';
import { RepoFileService } from './repo-file.service';
import { CreateRepositoryDto } from './dto/create-repository.dto';
import { UpdateRepositoryDto } from './dto/update-repository.dto';
import { CommitPushDto } from './dto/commit-push.dto';
import { AddTagDto } from './dto/add-tag.dto';
import { PushTagDto } from './dto/push-tag.dto';
import { WriteFileDto } from './dto/write-file.dto';
import { JwtAuthGuard } from 'src/jwt/jwt-auth.guard';
import { ApiBearerAuth, ApiTags } from '@nestjs/swagger';

@Controller('repos')
@ApiTags('代码仓库')
@ApiBearerAuth('jwt')
@UseGuards(JwtAuthGuard) // 打开你项目里的鉴权守卫
export class RepoController {
  constructor(
    private readonly repoService: RepositoryService,
    private readonly gitService: GitService,
    private readonly fileService: RepoFileService,
  ) {}

  private uid(req: any): string {
    // 根据你实际登录信息调整
    return req.user?.userId ?? req.user?.id;
  }

  // ---------- 仓库 CRUD ----------

  @Get()
  list(@Req() req) {
    return this.repoService.list(this.uid(req));
  }

  @Post()
  create(@Req() req, @Body() dto: CreateRepositoryDto) {
    return this.repoService.create(this.uid(req), dto);
  }

  @Put(':id')
  update(@Req() req, @Param('id') id: string, @Body() dto: UpdateRepositoryDto) {
    return this.repoService.update(id, this.uid(req), dto);
  }

  @Delete(':id')
  async remove(@Req() req, @Param('id') id: string) {
    await this.repoService.remove(id, this.uid(req));
    return { removed: true };
  }

  // ---------- 状态 ----------

  @Get(':id/status')
  async status(@Req() req, @Param('id') id: string) {
    const repo = await this.repoService.findOwned(id, this.uid(req));
    return this.gitService.status(repo);
  }

  // ---------- 拉取 ----------

  @Post(':id/pull')
  async pull(@Req() req, @Param('id') id: string) {
    const repo = await this.repoService.findOwned(id, this.uid(req));
    return this.gitService.pull(repo);
  }

  @Post(':id/rebase-abort')
  async abortRebase(@Req() req, @Param('id') id: string) {
    const repo = await this.repoService.findOwned(id, this.uid(req));
    return this.gitService.abortRebase(repo);
  }

  // ---------- 提交并推送 ----------

  @Post(':id/commit-push')
  async commitPush(@Req() req, @Param('id') id: string, @Body() dto: CommitPushDto) {
    const repo = await this.repoService.findOwned(id, this.uid(req));
    return this.gitService.commitAndPush(repo, dto.message, dto.files);
  }

  // ---------- 标签 ----------

  @Get(':id/tags')
  async listTags(@Req() req, @Param('id') id: string) {
    const repo = await this.repoService.findOwned(id, this.uid(req));
    return this.gitService.listTags(repo);
  }

  @Post(':id/tag')
  async addTag(@Req() req, @Param('id') id: string, @Body() dto: AddTagDto) {
    const repo = await this.repoService.findOwned(id, this.uid(req));
    return this.gitService.addTag(repo, dto.tag, dto.message);
  }

  @Post(':id/tag/push')
  async pushTag(@Req() req, @Param('id') id: string, @Body() dto: PushTagDto) {
    const repo = await this.repoService.findOwned(id, this.uid(req));
    return this.gitService.pushTag(repo, dto.tag);
  }

  @Post(':id/tags/push-all')
  async pushAllTags(@Req() req, @Param('id') id: string) {
    const repo = await this.repoService.findOwned(id, this.uid(req));
    return this.gitService.pushAllTags(repo);
  }

  // ---------- 文件 ----------

  @Get(':id/tree')
  async tree(@Req() req, @Param('id') id: string, @Query('path') p = '') {
    const repo = await this.repoService.findOwned(id, this.uid(req));
    return this.fileService.tree(repo, p);
  }

  @Get(':id/file')
  async readFile(@Req() req, @Param('id') id: string, @Query('path') p: string) {
    const repo = await this.repoService.findOwned(id, this.uid(req));
    return this.fileService.readFile(repo, p);
  }

  @Put(':id/file')
  async writeFile(@Req() req, @Param('id') id: string, @Body() dto: WriteFileDto) {
    const repo = await this.repoService.findOwned(id, this.uid(req));
    return this.fileService.writeFile(repo, dto.path, dto.content);
  }

  @Delete(':id/file')
  async removeFile(@Req() req, @Param('id') id: string, @Query('path') path: string) {
    const repo = await this.repoService.findOwned(id, this.uid(req));
    return this.fileService.remove(repo, path);
  }

  @Delete(':id/dir')
  async removeDir(@Req() req, @Param('id') id: string, @Query('path') path: string) {
    const repo = await this.repoService.findOwned(id, this.uid(req));
    return this.fileService.removeDir(repo, path);
  }

  @Post(':id/dir')
  async mkdir(@Req() req, @Param('id') id: string, @Body() body: { path: string }) {
    const repo = await this.repoService.findOwned(id, this.uid(req));
    return this.fileService.mkdir(repo, body.path);
  }

  @Get(':id/branches')
  async branches(@Req() req, @Param('id') id: string) {
    const repo = await this.repoService.findOwned(id, this.uid(req));
    return this.gitService.listBranches(repo);
  }

  @Post(':id/checkout')
  async checkout(@Req() req, @Param('id') id: string, @Body() body: { branch: string }) {
    if (!body?.branch) {
      throw new HttpException('分支名不能为空', HttpStatus.BAD_REQUEST);
    }
    const repo = await this.repoService.findOwned(id, this.uid(req));
    const result = await this.gitService.checkout(repo, body.branch);
    // 同步更新数据库里的 branch 字段，后续 pull/push 才能用对分支
    await this.repoService.updateBranch(id, result.branch);
    return result;
  }
}
