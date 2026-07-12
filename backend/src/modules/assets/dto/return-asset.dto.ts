import { IsString, IsOptional } from 'class-validator';
import { ReturnAssetDto as IReturnAssetDto } from '@assetflow/shared';

export class ReturnAssetDto implements IReturnAssetDto {
  @IsString()
  @IsOptional()
  conditionCheckinNotes?: string;
}
