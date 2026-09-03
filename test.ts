let content = `
this.msgs.showMessage_Failure(abText.$("Titles_Error"),
                    abText.$("Errors_CannotEnroll", [ result.data.error ]));
`;

let re = new RegExp(`abText\\.\\$\\( *"(.*?)".*?\\)`, 'gms');
let matches = content.matchAll(re);
for (let match of matches) {
    console.log(match[1]);
}