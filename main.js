const { Storage } = require('megajs');
const readline = require('readline');
const clipboardy = require('clipboardy');
const inquirer = require('inquirer');

function preguntar(prompt) {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
  });
  return new Promise(resolve => rl.question(prompt, ans => {
    rl.close();
    resolve(ans);
  }));
}

async function explorarJSON() {
  // 1. Pedir credenciales
  const email = await preguntar("Correo MEGA: ");
  const password = await preguntar("Contraseña MEGA: ");
  const credenciales = await inquirer.prompt([
      {type : 'input', name : 'email', message: 'Correo MEGA:'},
      {type : 'password', name : 'password', message: 'Password MEGA:', mask: '*'}
  ]); 

  // 2. Conectar a MEGA
  const storage = await new Storage({ email: credenciales.email, password: credenciales.password }).ready;

  // 3. Buscar archivo data.json
  const archivo = storage.root.children.find(f => f.name === 'dataOnline.json');
  if (!archivo) {
    console.log("No se encontró data.json.");
    return;
  }

  // 4. Leer contenido
  let contenido = "";
  const stream = archivo.download();
  stream.on("data", chunk => contenido += chunk.toString());

stream.on("end", async () => {
  try {
    const jsonData = JSON.parse(contenido);
    const keys = Object.keys(jsonData);
    let continuar = true;

    while (continuar) {
      // 5. Enumerar claves
      console.log("\n--- CLAVES DISPONIBLES ---");
      keys.forEach((k, i) => console.log(`${i + 1}. ${k}`));

      const num = await preguntar("\nElige el número de la clave: ");
      const index = parseInt(num) - 1;

      if (index >= 0 && index < keys.length) {
        const key = keys[index];
        let enMismaClave = true;

        while (enMismaClave) {
          console.log(`\nContenido de "${key}":`);

          // 7. Enumerar contenido (con censura de clave)
          jsonData[key].forEach((item, i) => {
            const visualItem = { ...item };
            if (visualItem.clave) visualItem.clave = "********";
            console.log(`${i + 1}. ${JSON.stringify(visualItem)}`);
          });

          // 8. Preguntar número de elemento
          const numElem = await preguntar("\nElige el número del elemento para copiar: ");
          const elemIndex = parseInt(numElem) - 1;

          if (elemIndex >= 0 && elemIndex < jsonData[key].length) {
            const elegido = jsonData[key][elemIndex];
            const campos = Object.keys(elegido);

            const numCampo = "1"
            const campoIndex = parseInt(numCampo) - 1;

            if (campoIndex >= 0 && campoIndex < campos.length) {
              const valor = String(elegido[campos[campoIndex]]);
              clipboardy.writeSync(valor);
              console.log(`\n Valor de "${campos}" copiado al portapapeles.`);
            } else {
              console.log("Número de campo inválido.");
            }
          }

          // --- MENÚ DE NAVEGACIÓN ---
          console.log("\n¿Qué deseas hacer ahora?");
          console.log("1. Volver a elegir una CLAVE (Categoría)");
          console.log("2. Volver a elegir un ELEMENTO (de esta misma categoría)");
          console.log("3. Salir");
          
          const opcion = await preguntar("Selecciona una opción: ");

          if (opcion === "1") {
            enMismaClave = false; // Rompe el bucle interno para volver al de claves
          } else if (opcion === "2") {
            // No hace nada, el bucle 'enMismaClave' se repite
            console.log("\nRecargando elementos...");
          } else {
            console.log("¡Adiós!");
            continuar = false;   // Rompe el bucle principal
            enMismaClave = false; // Rompe el bucle interno
          }
        }
      } else {
        console.log("Número de clave inválido.");
      }
    }
  } catch (err) {
    console.error("Error en la aplicación:", err.message);
  }
});    
         
}

explorarJSON().catch(console.error);
