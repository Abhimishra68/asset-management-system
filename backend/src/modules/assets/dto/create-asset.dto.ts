import { IsString, IsNotEmpty, IsOptional, IsNumber, IsBoolean, IsArray, IsObject } from 'class-validator';
import { CreateAssetDto as ICreateAssetDto } from '@assetflow/shared';

export class CreateAssetDto implements ICreateAssetDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  categoryId: string;

  @IsString()
  @IsOptional()
  serialNumber?: string;

  @IsString()
  @IsOptional()
  acquisitionDate?: string;

  @IsNumber()
  @IsOptional()
  acquisitionCost?: number;

  @IsString()
  @IsOptional()
  condition?: string;

  @IsString()
  @IsOptional()
  location?: string;

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  photoUrls?: string[];

  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  documentUrls?: string[];

  @IsBoolean()
  @IsOptional()
  isBookable?: boolean;

  @IsObject()
  @IsOptional()
  customFields?: Record<string, any>;
}
