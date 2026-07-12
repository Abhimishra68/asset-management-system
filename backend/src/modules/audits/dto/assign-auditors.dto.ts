import { IsArray, ArrayNotEmpty, IsString } from 'class-validator';

export class AssignAuditorsDto {
  @IsArray()
  @ArrayNotEmpty()
  @IsString({ each: true })
  auditorIds: string[];
}
