import { Type } from 'class-transformer';
import {
  IsIn,
  IsInt,
  IsNotEmpty,
  Max,
  Min,
  ValidateIf,
} from 'class-validator';

export abstract class PaginationQueryDto {
  @Type(() => Number)
  @IsNotEmpty()
  @IsInt()
  @Min(0)
  pageStart: number;

  @Type(() => Number)
  @IsNotEmpty()
  @IsInt()
  @Min(5)
  @Max(100)
  pageSize: number;

  pageSort?: string;

  @ValidateIf((query: PaginationQueryDto) => Boolean(query.pageSort))
  @IsIn(['ASC', 'DESC'])
  pageOrder?: 'ASC' | 'DESC';
}
