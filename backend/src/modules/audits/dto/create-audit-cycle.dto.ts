import { IsString, IsOptional, IsDateString, IsNotEmpty } from 'class-validator';

export class CreateAuditCycleDto {
  @IsString()
  @IsOptional()
  scopeDepartmentId?: string;

  @IsString()
  @IsOptional()
  scopeLocation?: string;

  @IsDateString()
  @IsNotEmpty()
  dateRangeStart: string;

  @IsDateString()
  @IsNotEmpty()
  dateRangeEnd: string;
}
