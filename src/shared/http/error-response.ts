import { ApiProperty, ApiPropertyOptional, ApiSchema } from '@nestjs/swagger';

@ApiSchema({ name: 'ErrorResponse' })
export class ErrorResponse {
	@ApiProperty({ example: 'INVOICES_ALREADY_VOIDED' })
	code!: string;

	@ApiProperty({ example: 'Invoice is already voided' })
	message!: string;

	@ApiPropertyOptional({ type: 'object', additionalProperties: true })
	details?: Record<string, unknown>;

	@ApiProperty({ example: '2f4e6a8c-1b3d-4f5a-8c7e-9d0b1a2c3e4f' })
	requestId!: string;
}
