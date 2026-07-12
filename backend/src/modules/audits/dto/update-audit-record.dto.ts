import { IsEnum, IsNotEmpty } from 'class-validator';
import { AuditResult } from '@assetflow/shared';

export class UpdateAuditRecordDto {
  @IsEnum(AuditResult)
  @IsNotEmpty()
  result: AuditResult;
}
