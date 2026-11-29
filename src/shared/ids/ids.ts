import { v7 } from 'uuid';

export abstract class Ids {
	abstract next(): string;
}

export class UuidV7Ids extends Ids {
	next(): string {
		return v7();
	}
}
