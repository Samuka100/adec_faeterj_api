import { Type } from 'class-transformer';
import {
  IsDate,
  IsEnum,
  IsNotEmpty,
  ValidateIf,
} from 'class-validator';
import { LocacaoStatus } from '../../enum/locacao-status.enum.js';

export class UpdateLocacaoStatusDto {
  @IsEnum(LocacaoStatus, { message: 'Status de locação inválido' })
  status: LocacaoStatus;

  @ValidateIf((input: UpdateLocacaoStatusDto) =>
    input.status === LocacaoStatus.CONCLUIDA
  )
  @IsNotEmpty({ message: 'Data real de devolução é obrigatória para concluir' })
  @Type(() => Date)
  @IsDate({ message: 'Data de devolução real inválida' })
  dataDevolucaoReal?: Date;
}
