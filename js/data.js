// Person 1 - Jolanda
// Obs: state.js och index.js anropar hamtaData("schema") och hamtaData("medlemmar").
// Byter ni namn här måste ni byta dem i state.js och index.js också.

const DATA_SOKVAGAR = {
  medlemmar: "data/eif_medlemsregister_2027.json",
  schema: "data/eif_traningsschema_vinter_var_2027.json"
};

const dataCache = {};

function hamtaData(namn) {
  if (!dataCache[namn]) {
    dataCache[namn] = fetch(DATA_SOKVAGAR[namn]).then(svar => {
      if (!svar.ok) {
        throw new Error("Kunde inte ladda " + DATA_SOKVAGAR[namn] + " (" + svar.status + ")");
      }
      return svar.json();
    });
  }
  return dataCache[namn];
}
