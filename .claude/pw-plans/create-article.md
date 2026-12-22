# Coverage Plan: Create article

**Actor:** `user` (autenticado); `guest` solo para los casos de acceso
**Feature area:** Editor de artículos (`/editor`) → página del artículo → Global Feed
**Primary goal:** El usuario publica un artículo con dos tags y lo encuentra en el Global Feed.
**Suggested file:** `tests/user/create-article.spec.ts` (new) y `tests/guest/create-article-access.spec.ts` (new)
**Existing related tests:** ninguno sobre artículos. `User smoke › Authenticated session is active` ya comprueba que se ve "New Article".

## Context

El proyecto solo tiene pruebas smoke. Este plan define qué cubrir al crear un artículo, para generar después cada test con `pw-new-test`. Al aprobarlo solo se guarda como `.claude/pw-plans/create-article.md`; no se escriben tests ni se cambia la app.

## Assumptions

- **Login:** los tests de `user` empiezan en la home con la sesión guardada por `tests/auth.setup.ts`, no con login por la UI (decidido contigo).
- **Limpieza:** cada artículo creado se borra al terminar, también si el test falla (decidido contigo).
- **Alcance:** editar y borrar artículos quedan para otro plan (decidido contigo).
- **Datos:** cada test usa un título único y crea su propio artículo.
- **Feed inicial:** un usuario autenticado llega a "Your Feed", no a "Global Feed". El flujo principal necesita cambiar de pestaña.
- **Posición en el feed:** los artículos actuales vienen del más nuevo al más antiguo, 10 por página, así que se espera el nuevo en la primera.

## Test cases

### Happy path

1. **User can publish an article with two tags and find it in the Global Feed** — flujo completo de tu escenario _(P0)_
   - Pre: sesión de `user`; título único
   - Steps:
     - Desde la home, abrir "New Article"
     - Llenar título, descripción y body
     - Añadir dos tags, pulsando Enter después de cada uno
     - Publicar el artículo
     - En la página del artículo, volver a la home y abrir "Global Feed"
   - Expect:
     - Antes de publicar, los dos tags aparecen en el editor y el campo de tags queda vacío
     - Tras publicar, la URL es `/article/<slug>` y se ven el título, el body, los dos tags y el autor
     - En el Global Feed, la tarjeta con ese título muestra su descripción, autor y dos tags

2. **User can publish an article without tags** — los tags son opcionales _(P1)_ `?`
   - Pre: sesión de `user`; título único
   - Steps: llenar título, descripción y body; publicar
   - Expect: se abre la página del artículo con su título y body, sin tags

3. **User sees markdown formatting in the published article** — el body se escribe en markdown _(P1)_
   - Pre: sesión de `user`; body con un encabezado, una lista y un enlace
   - Steps: crear y publicar el artículo
   - Expect: se ven como encabezado, lista y enlace, sin los símbolos de markdown

### Edge cases

4. **User can remove a tag before publishing** — solo se publican los tags que quedan _(P1)_
   - Pre: sesión de `user`; dos tags añadidos
   - Steps: quitar el primer tag; publicar
   - Expect: el tag desaparece del editor; el artículo publicado muestra solo el segundo

5. **User can publish a tag typed without pressing Enter** — al publicar se añade el tag pendiente _(P2)_
   - Pre: sesión de `user`; formulario lleno
   - Steps: escribir un tag sin pulsar Enter; publicar
   - Expect: el artículo publicado muestra ese tag

6. **User cannot add the same tag twice** — el editor ignora duplicados exactos _(P2)_
   - Pre: sesión de `user` en el editor
   - Steps: añadir un tag; añadir otra vez el mismo texto
   - Expect: el tag aparece una sola vez y el campo queda vacío

7. **User cannot add a blank tag** — se ignoran los tags vacíos o con solo espacios _(P2)_
   - Pre: sesión de `user` en el editor
   - Steps: escribir solo espacios en el campo de tags y pulsar Enter; después, añadir un tag válido
   - Expect: solo aparece el tag válido

8. **User creates only one article when double-clicking Publish** — el formulario se bloquea durante el envío _(P2)_
   - Pre: sesión de `user`; formulario lleno con título único
   - Steps: hacer doble clic en publicar; ir al Global Feed
   - Expect: se abre la página del artículo y el feed contiene una sola tarjeta con ese título

### Negative cases

9. **User sees an error when publishing without a title** — campo obligatorio _(P1)_ `?`
   - Pre: sesión de `user` en el editor
   - Steps: llenar descripción y body; publicar
   - Expect: error sobre el título; sigue en el editor, conserva lo escrito y puede volver a publicar

10. **User sees an error when publishing without a description** — campo obligatorio _(P1)_ `?`
    - Pre / Steps / Expect: igual que el 9, dejando vacía la descripción

11. **User sees an error when publishing without a body** — campo obligatorio _(P1)_ `?`
    - Pre / Steps / Expect: igual que el 9, dejando vacío el body

12. **User can publish after correcting a validation error** — recuperación tras un rechazo _(P1)_ `?`
    - Pre: sesión de `user`; error por falta de título
    - Steps: añadir un título único; publicar
    - Expect: se abre la página del artículo con los datos escritos

13. **User sees an error when the title is already used** — colisión con un artículo propio _(P1)_ `?`
    - Pre: sesión de `user`; artículo propio ya publicado
    - Steps: crear otro artículo con el mismo título; publicar
    - Expect: error sobre el título; sigue en el editor

14. **Guest cannot see the New Article option** — la acción es solo para autenticados _(P1)_
    - Pre: sin sesión
    - Steps: abrir la home
    - Expect: se ven "Sign in" y "Sign up", pero no "New Article"

15. **Guest cannot open the editor by URL** — ruta protegida _(P2)_
    - Pre: sin sesión, en la home
    - Steps: abrir `/editor` directamente
    - Expect: no se muestra el formulario. La app no redirige al login: solo cancela la navegación

## Out of scope

- **Editar y borrar artículos:** otro plan; aquí borrar es solo limpieza.
- **Credenciales inválidas y registro:** pertenecen a un plan de autenticación.
- **Errores 500 o de red:** requieren simular la API.
- **Longitud máxima de los campos:** el frontend no define límites.
- **HTML malicioso en el body:** lo cubre el sanitizer de Angular; mejor como test unitario.
- **Paginación y filtro por tag:** pertenecen a un plan del feed.
- **Que un guest vea el artículo nuevo:** sin sesión, la API devolvió solo los 10 artículos de Bondar Academy. Es posible que cada artículo lo vea solo su autor.

## Open questions

- **Validaciones (9–13):** el editor no valida nada; todo depende de la API, cuyo código no está en este repo. Hay que confirmar qué rechaza y el texto exacto al escribir cada test. Si acepta un campo vacío, ese caso se elimina o se registra como bug.
- **Artículo sin tags (2):** falta confirmar que la API lo acepta.
- **Sesión caducada:** por el código, un token inválido podría impedir que la app arranque (`initAuth` en `app.config.ts`). No lo he comprobado; conviene revisarlo en el plan de autenticación.

## Implementation notes

- **Limpieza:** conviene un fixture en `playwright-utils/fixtures/index.ts` que borre los artículos incluso si el test falla.
- **Quitar un tag (4):** el icono no tiene texto ni rol. Las reglas del proyecto piden añadir un `data-testid`, un cambio solo aditivo en `editor.component.html` que habría que aprobar.
- **"Global Feed":** es un `<a>` sin `href`, así que no se puede localizar con el rol `link`; hay que usar su texto.

## Verification

- Ejecutar cada test nuevo con `npm run test:e2e -- --project=user` (o `--project=guest`).
- Confirmar que al terminar no quedan artículos de prueba en el Global Feed de la cuenta.
