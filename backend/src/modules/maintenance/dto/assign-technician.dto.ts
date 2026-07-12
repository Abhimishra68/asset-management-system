import { IsString, IsNotEmpty } from 'class-validator';

export class AssignTechnicianDto {
  @IsString()
  @IsNotEmpty()
  technicianAssignedId: string;
}
