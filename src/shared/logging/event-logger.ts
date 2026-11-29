import { Injectable } from '@nestjs/common';

export type LogFields = Record<string, string | number | boolean | null>;

@Injectable()
export class EventLogger {
	write(event: string, fields: LogFields = {}): void {
		console.info(JSON.stringify({ event, ...fields }));
	}
}
