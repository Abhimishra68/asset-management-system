import { Injectable, ConflictException, NotFoundException, BadRequestException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateDepartmentDto } from './dto/create-department.dto';
import { CreateCategoryDto } from './dto/create-category.dto';
import { Role, Status } from '@assetflow/shared';

@Injectable()
export class OrgService {
  constructor(private prisma: PrismaService) {}

  // ==========================================
  // DEPARTMENTS
  // ==========================================

  async createDepartment(dto: CreateDepartmentDto) {
    if (dto.parentId) {
      const parent = await this.prisma.department.findUnique({ where: { id: dto.parentId } });
      if (!parent) throw new NotFoundException('Parent department not found');
    }

    if (dto.headId) {
      const head = await this.prisma.employee.findUnique({ where: { id: dto.headId } });
      if (!head) throw new NotFoundException('Department head employee not found');
    }

    return this.prisma.department.create({
      data: {
        name: dto.name,
        parentId: dto.parentId || null,
        headId: dto.headId || null,
        status: dto.status || Status.Active,
      },
      include: { parent: true },
    });
  }

  async listDepartments() {
    return this.prisma.department.findMany({
      include: {
        parent: true,
        head: {
          select: { id: true, name: true, email: true },
        },
      },
    });
  }

  async updateDepartment(id: string, dto: CreateDepartmentDto) {
    const dept = await this.prisma.department.findUnique({ where: { id } });
    if (!dept) throw new NotFoundException('Department not found');

    if (dto.parentId) {
      if (dto.parentId === id) {
        throw new BadRequestException('A department cannot be its own parent');
      }
      
      // Circular reference check
      const isCircular = await this.checkCircularReference(id, dto.parentId);
      if (isCircular) {
        throw new ConflictException('Circular reference detected in department hierarchy');
      }
    }

    return this.prisma.department.update({
      where: { id },
      data: {
        name: dto.name,
        parentId: dto.parentId === '' ? null : (dto.parentId || dept.parentId),
        headId: dto.headId === '' ? null : (dto.headId || dept.headId),
        status: dto.status || dept.status,
      },
    });
  }

  private async checkCircularReference(departmentId: string, parentId: string): Promise<boolean> {
    let currentParentId = parentId;
    while (currentParentId) {
      if (currentParentId === departmentId) {
        return true;
      }
      const dept = await this.prisma.department.findUnique({
        where: { id: currentParentId },
        select: { parentId: true },
      });
      currentParentId = dept?.parentId || null;
    }
    return false;
  }

  // ==========================================
  // ASSET CATEGORIES
  // ==========================================

  async createCategory(dto: CreateCategoryDto) {
    const existing = await this.prisma.assetCategory.findFirst({
      where: { name: { equals: dto.name, mode: 'insensitive' } },
    });
    if (existing) throw new ConflictException('Category with this name already exists');

    return this.prisma.assetCategory.create({
      data: {
        name: dto.name,
        customFields: dto.customFields ? JSON.parse(JSON.stringify(dto.customFields)) : null,
      },
    });
  }

  async listCategories() {
    return this.prisma.assetCategory.findMany({
      orderBy: { name: 'asc' },
    });
  }

  async updateCategory(id: string, dto: CreateCategoryDto) {
    const category = await this.prisma.assetCategory.findUnique({ where: { id } });
    if (!category) throw new NotFoundException('Category not found');

    return this.prisma.assetCategory.update({
      where: { id },
      data: {
        name: dto.name || category.name,
        customFields: dto.customFields ? JSON.parse(JSON.stringify(dto.customFields)) : category.customFields,
      },
    });
  }

  // ==========================================
  // EMPLOYEE DIRECTORY & PROMOTIONS
  // ==========================================

  async listEmployees(search?: string, departmentId?: string, role?: Role, status?: Status) {
    const where: any = {};
    if (departmentId) where.departmentId = departmentId;
    if (role) where.role = role;
    if (status) where.status = status;

    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
      ];
    }

    const employees = await this.prisma.employee.findMany({
      where,
      include: { department: true },
      orderBy: { name: 'asc' },
    });

    return employees.map(({ passwordHash: _, ...result }) => result);
  }

  async promoteEmployee(id: string, targetRole: Role, actorId: string) {
    const employee = await this.prisma.employee.findUnique({ where: { id } });
    if (!employee) throw new NotFoundException('Employee not found');

    if (targetRole !== Role.DepartmentHead && targetRole !== Role.AssetManager && targetRole !== Role.Employee) {
      throw new BadRequestException('Invalid target role for promotion');
    }

    const updated = await this.prisma.employee.update({
      where: { id },
      data: { role: targetRole },
    });

    // Log this action
    await this.prisma.activityLog.create({
      data: {
        actorId,
        action: 'PROMOTE',
        entityType: 'Employee',
        entityId: id,
        metadata: { oldRole: employee.role, newRole: targetRole },
      },
    });

    const { passwordHash: _, ...result } = updated;
    return result;
  }
}
