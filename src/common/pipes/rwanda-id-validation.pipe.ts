import { PipeTransform, Injectable, BadRequestException } from '@nestjs/common';

@Injectable()
export class RwandaIdValidationPipe implements PipeTransform {
  transform(value: string) {
    // Rwanda National ID: 16 digits
    const rwandaIdRegex = /^\d{16}$/;
    if (!rwandaIdRegex.test(value)) {
      throw new BadRequestException({
        success: false,
        message: {
          en: 'Invalid Rwanda National ID. It must be exactly 16 digits.',
          rw: 'Indangamuntu y\'u Rwanda si yo. Igomba kuba imibare 16.',
        },
      });
    }
    return value;
  }
}
