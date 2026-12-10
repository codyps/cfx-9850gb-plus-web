/* tslint:disable */
/* eslint-disable */

export class WebEmulator {
    free(): void;
    [Symbol.dispose](): void;
    /**
     * Fill `out` with the 128x64 framebuffer (palette indices 0..=3).
     */
    copy_framebuffer(out: Uint8Array): void;
    /**
     * "CFX-9850G" or "CFX-9850GB Plus", inferred from the ROM size.
     */
    model(): string;
    constructor(cpu_rom: Uint8Array, main_rom: Uint8Array);
    pc(): number;
    release_keys(): void;
    /**
     * Run at most `cycles` clock cycles.
     */
    run(cycles: number): void;
    /**
     * Set the 12-byte KO1..KO12 matrix.  Extra bytes are ignored.
     */
    set_matrix(matrix: Uint8Array): void;
}

export type InitInput = RequestInfo | URL | Response | BufferSource | WebAssembly.Module;

export interface InitOutput {
    readonly memory: WebAssembly.Memory;
    readonly __wbg_webemulator_free: (a: number, b: number) => void;
    readonly webemulator_copy_framebuffer: (a: number, b: number, c: number, d: any) => void;
    readonly webemulator_model: (a: number) => [number, number];
    readonly webemulator_new: (a: number, b: number, c: number, d: number) => [number, number, number];
    readonly webemulator_pc: (a: number) => number;
    readonly webemulator_release_keys: (a: number) => void;
    readonly webemulator_run: (a: number, b: number) => void;
    readonly webemulator_set_matrix: (a: number, b: number, c: number) => void;
    readonly __wbindgen_externrefs: WebAssembly.Table;
    readonly __wbindgen_malloc: (a: number, b: number) => number;
    readonly __wbindgen_free: (a: number, b: number, c: number) => void;
    readonly __externref_table_dealloc: (a: number) => void;
    readonly __wbindgen_start: () => void;
}

export type SyncInitInput = BufferSource | WebAssembly.Module;

/**
 * Instantiates the given `module`, which can either be bytes or
 * a precompiled `WebAssembly.Module`.
 *
 * @param {{ module: SyncInitInput }} module - Passing `SyncInitInput` directly is deprecated.
 *
 * @returns {InitOutput}
 */
export function initSync(module: { module: SyncInitInput } | SyncInitInput): InitOutput;

/**
 * If `module_or_path` is {RequestInfo} or {URL}, makes a request and
 * for everything else, calls `WebAssembly.instantiate` directly.
 *
 * @param {{ module_or_path: InitInput | Promise<InitInput> }} module_or_path - Passing `InitInput` directly is deprecated.
 *
 * @returns {Promise<InitOutput>}
 */
export default function __wbg_init (module_or_path?: { module_or_path: InitInput | Promise<InitInput> } | InitInput | Promise<InitInput>): Promise<InitOutput>;
