import { IsString, IsNotEmpty, IsEnum } from 'class-validator';

export enum MaintenancePriority {
  Low = 'Low',
  Medium = 'Medium',
  High = 'High',
  Critical = 'Critical',
}

export class CreateMaintenanceDto {
  @IsString()
  @IsNotEmpty()
  assetId: string;

  @IsString()
  @IsNotEmpty()
  issueDescription: string;

  @IsString()
  @IsNotEmpty()
  @IsEnum(MaintenancePriority)
  priority: string;
}
