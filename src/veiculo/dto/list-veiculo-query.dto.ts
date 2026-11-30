import { IsIn, IsOptional } from 'class-validator';
import { PaginationQueryDto } from '../../common/dto/pagination-query.dto.js';

const VEICULO_SORT_FIELDS = [
  'name',
  'modelo',
  'ano',
  'cor',
  'tipo',
  'placa',
  'preco',
  'status',
  'createdAt',
  'updatedAt',
] as const;

export class ListVeiculoQueryDto extends PaginationQueryDto {
  @IsOptional()
  @IsIn(VEICULO_SORT_FIELDS)
  declare pageSort?: string;
}
