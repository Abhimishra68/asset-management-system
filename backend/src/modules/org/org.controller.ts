import { Controller, Get, Post, Put, Body, Param, Query, UseGuards, Req } from '@nestjs/common';
import { OrgService } from './org.service';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { JwtAuthGuard } from '../../common/guards/jwt-auth.guard';
import { RolesGuard, Roles } from '../../common/guards/roles.guard';
import { Role, Status } from '@assetflow/shared';

@Controller('org')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrgController {
  constructor(private orgService: OrgService) {}

  // ==========================================
  // DEPARTMENTS
  // ==========================================

  @Post('departments')
  @Roles(Role.Admin, Role.AssetManager)
  async createDepartment(@Body() dto: CreateDepartmentDto) {
    return this.orgService.createDepartment(dto);
  }

  @Get('departments')
  async listDepartments() {
    return this.orgService.listDepartments();
  }

  @Put('departments/:id')
  @Roles(Role.Admin, Role.AssetManager)
  async updateDepartment(@Param('id') id: string, @Body() dto: CreateDepartmentDto) {
    return this.orgService.updateDepartment(id, dto);
  }

  // ==========================================
  // ASSET CATEGORIES
  // ==========================================

  @Post('categories')
  @Roles(Role.Admin, Role.AssetManager)
  async createCategory(@Body() dto: CreateCategoryDto) {
    return this.orgService.createCategory(dto);
  }

  @Get('categories')
  async listCategories() {
    return this.orgService.listCategories();
  }

  @Put('categories/:id')
  @Roles(Role.Admin, Role.AssetManager)
  async updateCategory(@Param('id') id: string, @Body() dto: CreateCategoryDto) {
    return this.orgService.updateCategory(id, dto);
  }

  // ==========================================
  // EMPLOYEES & DIRECTORY
  // ==========================================

  @Get('employees')
  async listEmployees(
    @Query('search') search?: string,
    @Query('departmentId') departmentId?: string,
    @Query('role') role?: Role,
    @Query('status') status?: Status,
  ) {
    return this.orgService.listEmployees(search, departmentId, role, status);
  }

  @Post('employees/:id/promote')
  @Roles(Role.Admin)
  async promoteEmployee(
    @Param('id') id: string,
    @Body('role') targetRole: Role,
    @Req() req: any,
  ) {
    return this.orgService.promoteEmployee(id, targetRole, req.user.id);
  }
}
