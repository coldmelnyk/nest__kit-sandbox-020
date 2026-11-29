export abstract class DevSeed {
	abstract readonly name: string;

	abstract run(): Promise<void>;
}
