import fs from "node:fs";
import path from "node:path";
import { pathToFileURL } from 'node:url';

/* Add support for multiple languages. */
/* Add support for checking ab-dev dependencies texts. */

export class abText_Validator_Class {
    constructor() {
        
    }

    async check_Async(tsconfigFSPath: string, libFSPaths: Array<string>,
            ignoreTexts: Array<string>): Promise<void> {
        // tsconfigFSPath = path.resolve(tsconfigFSPath);
        // let t = await import(pathToFileURL(tsconfigFSPath).href);
        // console.log(t);

        let langFSPaths = this.#getLangFilePaths(tsconfigFSPath, libFSPaths);
        let translations = await this.#getTranslations_Async(langFSPaths);

        let missingTexts: Array<string> = [];
        let texts = this.#getTexts(libFSPaths, translations, missingTexts);

        let missingTextsTemplate = "";
        for (let text of missingTexts) {
            if (!ignoreTexts.includes(text))
                missingTextsTemplate += `\r\n${text}: `;
        }

        if (missingTextsTemplate !== "") {
            console.log("\r\nMISSING TEXTS");
            console.log(missingTextsTemplate);
        } else 
            console.log("\r\nNo missing texts.");
    }

    #getLangFilePaths(tsconfigFSPath: string, libFSPaths: Array<string>): Array<string> {
        let scriptFSPaths = [];
        
        let pkgFSPaths = [];
        for (let libFSPath of libFSPaths)
            pkgFSPaths.push(libFSPath);

        let nodeFSPath = path.join(tsconfigFSPath, "node_modules");
        if (fs.existsSync(nodeFSPath)) {
            let pkgNames = fs.readdirSync(nodeFSPath);
            for (let pkgName of pkgNames)
                pkgFSPaths.push(path.join(nodeFSPath, pkgName));
        }

        for (let pkgFSPath of pkgFSPaths) {
            let langFSPath = path.join(pkgFSPath, "ts-lib/languages");
            if (!fs.existsSync(langFSPath))
                continue;

            let scriptNames = fs.readdirSync(langFSPath);
            for (let scriptName of scriptNames)
                scriptFSPaths.push(path.join(langFSPath, scriptName));
        }

        return scriptFSPaths;
    }

    #getLineAndCol(content: string, index: number): { line: number, col: number, } {
        let linesArr = content.substring(0, index).split("\r\n");
        let line = linesArr.length;
        linesArr.pop();
        let col = index - linesArr.join("\r\n").length;

        return {
            line: line,
            col: col,
        }
    }

    #getTexts(libFSPaths: Array<string>, translations: {[text: string]: string},
            missingTexts: Array<string>): Array<string> {
        let texts: Array<string> = [];
        for (let libFSPath of libFSPaths)
            this.#getTexts_Helper(texts, libFSPath, translations, missingTexts);

        return texts;
    }

    #getTexts_FromHtml(texts: Array<string>, fsPath: string, 
            translations: {[text: string]: string}, missingTexts: Array<string>): void {
        let res = [
            new RegExp(`\\$abText\\( *'(.*?)'.*?\\)`, 'gms'),
            new RegExp(`\\$abText\\( *"(.*?)".*?\\)`, 'gms'),
        ]
        for (let re of res) {
            let content = fs.readFileSync(fsPath).toString();

            let matches = content.matchAll(re);
            for (let match of matches) {
                if (!(match[1] in translations)) {
                    if (!missingTexts.includes(match[1]))
                        missingTexts.push(match[1]);
                    let pos = this.#getLineAndCol(content, match.index);

                    console.log(`No text '${match[1]}' in '${fsPath}:${pos.line}:${pos.col}'.`);
                }

                texts.push(match[1]);
            }
        }
    }

    #getTexts_FromTS(texts: Array<string>, fsPath: string,
            translations: {[text: string]: string}, missingTexts: Array<string>): void {
        let res = [
            new RegExp(`abText\\.\\$\\( *'(.*?)'.*?\\)`, 'gms'),
            new RegExp(`abText\\.\\$\\( *"(.*?)".*?\\)`, 'gms'),
            new RegExp(`abText\\.\\$\\( *\`(.*?)\`.*?\\)`, 'gms'),
            new RegExp(`\\$abText\\( *'(.*?)'.*?\\)`, 'gms'),
            new RegExp(`\\$abText\\( *"(.*?)".*?\\)`, 'gms'),
        ]
        for (let re of res) {
            let content = fs.readFileSync(fsPath).toString();

            let matches = content.matchAll(re);
            for (let match of matches) {
                if (!(match[1] in translations)) {
                    if (!missingTexts.includes(match[1]))
                        missingTexts.push(match[1]);
                    let pos = this.#getLineAndCol(content, match.index);

                    console.log(`No text '${match[1]}' in '${fsPath}:${pos.line}:${pos.col}'.`);
                }

                texts.push(match[1]);
            }
        }
    }

    #getTexts_Helper(texts: Array<string>, dirFSPath: string, 
            translations: {[text: string]: string}, missingTexts: Array<string>): void {
        let fileNames = fs.readdirSync(dirFSPath);
        for (let fileName of fileNames) {
            let fsPath = path.join(dirFSPath, fileName);
            if (fs.lstatSync(fsPath).isDirectory())
                this.#getTexts_Helper(texts, fsPath, translations, missingTexts);
            else {
                let ext = path.extname(fsPath);
                if (ext === ".ts")
                    this.#getTexts_FromTS(texts, fsPath, translations, missingTexts);
                else if (ext === ".html")
                    this.#getTexts_FromHtml(texts, fsPath, translations, missingTexts);
            }
        }
    }

    async #getTranslations_Async(langFSPaths: Array<string>): 
            Promise<{[text: string]: string}> {
        let texts: {[text: string]: string} = {};
        for (let langFSPath of langFSPaths) {
            console.log("Test", langFSPath);
            let langTexts = (await import(pathToFileURL(path.resolve(langFSPath))
                    .href)).default;
            for (let text in langTexts)
                texts[text] = langTexts[text];
        }

        return texts;
    }
}
const abText_Validator = new abText_Validator_Class();
export default abText_Validator;