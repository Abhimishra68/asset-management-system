import { IsString, IsNotEmpty, IsIn, IsOptional } from 'class-validator';
import { AllocateAssetDto as IAllocateAssetDto } from '@assetflow/shared';

export class AllocateAssetDto implements IAllocateAssetDto {
  @IsString()
  @IsNotEmpty()
  @IsIn(['Employee', 'Department'])
  holderType: 'Employee' | 'Department';

  @IsString()
  @IsNotEmpty()
  holderId: string;

  @IsString()
  @IsOptional()
  expectedReturnDate?: string;
}
