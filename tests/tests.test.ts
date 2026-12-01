import { readdirSync, promises as fs$ } from 'node:fs';
import { resolve } from 'node:path';

import { defineConfig } from 'eslint/config';
import { Linter } from 'eslint';

import { prepareConfig } from '../configs';


describe.each<{
    modeDesc: string;
    config: Pick<NonNullable<Parameters<typeof prepareConfig>[0]>, 'jest'>;
    settings: Partial<Record<'jest', { version: number }>>;
}>([
    {
        modeDesc: 'vitest',
        config: { jest: { mode: 'vitest' } },
        settings: {}
    },
    {
        modeDesc: 'jest',
        config: { jest: true },
        settings: { jest: { version: 30 } }
    }
])('Eslint configs in $modeDesc mode', ({ config: conf, settings }) => {
    // eslint-disable-next-line @typescript-eslint/no-unsafe-type-assertion
    const config = defineConfig(
        ...prepareConfig({
            jest: conf.jest,
            json: true,
            lodash: true,
            node: true,
            react: { nextjs: true, a11y: true },
            testingLibrary: true
        }),
        {
            name: 'local-overrides',
            languageOptions: {
                parserOptions: {
                    disallowAutomaticSingleRunInference: true,
                    project: './tsconfig.test.json'
                },
                sourceType: 'module'
            },
            settings: {
                react: { version: '19.0' },
                ...settings
            }
        }
    ) as Linter.Config[];

    const testsDirname = resolve(process.cwd(), 'tests');
    const fixturesPath = resolve(testsDirname, 'fixtures');
    const files = readdirSync(fixturesPath, { withFileTypes: true }).filter(f => f.isFile() && f.name.startsWith('file-'));

    const linter = new Linter({ configType: 'flat' });
    beforeAll(async () => {
        // warm up rules
        const content = await fs$.readFile('tests/fixtures/file-test-ts.test.ts', { encoding: 'utf8' });
        linter.verify(
            content,
            config,
            'tests/fixtures/file-test-ts.test.ts'
        );
    });

    it.each(files)('should return no errors for $name', async ({ parentPath, name }) => {
        const content = await fs$.readFile(resolve(parentPath, name), { encoding: 'utf8' });

        let lintResult: unknown[] = [];
        function validate() {
            lintResult = linter.verify(
                content,
                config,
                resolve('tests/fixtures', name)
            );
        }

        expect(validate).not.toThrow();
        expect(lintResult).toStrictEqual([]);
    });
});

