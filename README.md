# Gogogo Market — TPO APIs (Frontend)

Frontend del **Marketplace** del TPO de Aplicaciones Interactivas (UADE). Es una tienda online de **figuras de anime** con estética de manga, hecha en **React + Vite**, que consume la API REST del backend en Spring Boot. El estado global de la aplicación se maneja con **Redux Toolkit**.

> ゴゴゴ — *"Llevate tu figura de anime"*

---

## Tecnologías

| Herramienta | Uso |
|---|---|
| [React 19](https://react.dev/) | Librería de UI |
| [Vite 8](https://vite.dev/) | Servidor de desarrollo |
| [React Router 7](https://reactrouter.com/) | Navegación entre vistas (`react-router-dom`) |
| [Redux Toolkit 2](https://redux-toolkit.js.org/) + [React Redux 9](https://react-redux.js.org/) | Estado global: un slice por entidad y `createAsyncThunk` para los pedidos al backend |
| [Axios](https://axios-http.com/) | Pedidos HTTP al backend (dentro de los thunks) |
| [Tailwind CSS 3](https://tailwindcss.com/) + [daisyUI 5](https://daisyui.com/) | Utilidades de estilo y componentes base |
| CSS por componente | Estilos propios de cada componente (`*.css`) |
| ESLint | Linter (reglas de React Hooks y React Refresh) |

---

## Requisitos previos

- **Node.js** 20.19+ o 22.12+ (lo pide Vite 8)
- **npm**
- El **backend del Marketplace** corriendo en `http://localhost:8080` (ver [Qué necesita el backend](#qué-necesita-el-backend))

---

## Instalación y ejecución

El proyecto de React está dentro de `Frontend/marketplace/`. Desde la carpeta de la entrega:

```bash
# 1. Ir a la carpeta del frontend
cd Frontend/marketplace

# 2. Instalar dependencias (incluye Redux Toolkit, React Redux y Axios)
npm install

# 3. Levantar el servidor de desarrollo
npm run dev
```

La app queda disponible en **http://localhost:5173**.

> ⚠️ Antes de abrir la app, levantá el backend. Si no está activo, las pantallas muestran *"No pudimos conectarnos con el servidor. Revisá que esté activo."*

### Scripts disponibles

| Comando | Qué hace |
|---|---|
| `npm run dev` | Levanta el servidor de desarrollo con recarga en caliente |
| `npm run build` | Genera la versión de producción en `dist/` |
| `npm run lint` | Corre ESLint sobre el proyecto (ver [Decisiones y limitaciones](#decisiones-y-limitaciones-conocidas)) |

---

## Estructura del proyecto

```
marketplace/
├── index.html              # HTML base (título "Gogogo Market" y favicon)
├── public/
│   └── Logo.jpg            # Logo / favicon
├── src/
│   ├── main.jsx            # Punto de entrada: instala el interceptor de 429 y monta
│   │                       # <Provider> → <BrowserRouter> → <ProtectionScreen> → <App />
│   ├── App.jsx             # Navbar + definición de rutas
│   ├── index.css           # Directivas de Tailwind
│   ├── views/              # Páginas (una por ruta); solo envuelven a un componente
│   │   ├── Home.jsx · Products.jsx · Product.jsx
│   │   ├── Login.jsx · Register.jsx · Profile.jsx · Orders.jsx
│   │   ├── Sell.jsx · SellerPublications.jsx · Admin.jsx
│   │   └── HowToBuy.jsx · Contact.jsx · NotFound.jsx
│   ├── components/         # Componentes (cada uno con su .css)
│   │   ├── Redux/              # Estado global
│   │   │   ├── store.js            # configureStore con los 5 reducers
│   │   │   ├── userSlice.js        # Sesión (token), usuario logueado y usuarios (admin)
│   │   │   ├── productSlice.js     # Catálogo, filtros, detalle y publicaciones del vendedor
│   │   │   ├── cartSlice.js        # Carrito
│   │   │   ├── orderSlice.js       # Compras
│   │   │   └── categorySlice.js    # Categorías
│   │   ├── Navbar.jsx · HomeBanner.jsx
│   │   ├── Catalog.jsx · ProductCard.jsx · ProductDetail.jsx
│   │   ├── CartModal.jsx       # Carrito y checkout en 3 pasos (con formulario de pago simulado)
│   │   ├── LoginForm.jsx · RegisterForm.jsx
│   │   ├── UserProfile.jsx     # Datos de la cuenta
│   │   ├── UserOrders.jsx      # Historial de compras
│   │   ├── SellerPanel.jsx     # Publicar figuras (y crear categorías si es admin)
│   │   ├── SellerPublications.jsx  # Administrar publicaciones activas y desactivadas
│   │   ├── AdminUsers.jsx      # Gestión de usuarios y permisos
│   │   ├── RateLimitGuard.js   # Interceptor de axios que detecta los 429 del backend
│   │   ├── ProtectionScreen.jsx    # Pantalla "Game Over" mientras dura el bloqueo
│   │   └── HowToBuyContent.jsx · ContactSection.jsx · NotFound.jsx
│   └── assets/
├── tailwind.config.js
├── postcss.config.js
├── vite.config.js
└── eslint.config.js
```

**Criterio de organización:** las *views* son páginas finitas que solo envuelven a un componente. Los *components* manejan la interfaz, y todo lo que viene del backend vive en Redux: los componentes leen el estado con `useSelector` y disparan las acciones con `useDispatch`. Ningún componente hace pedidos HTTP directamente.

---

## Estado global con Redux

El store (`components/Redux/store.js`) tiene **un slice por entidad del backend**:

| Slice | Qué guarda | Thunks (pedidos al backend) | Reducers síncronos |
|---|---|---|---|
| `user` | `token`, `currentUser`, `items` (usuarios, solo admin) | `loginUser`, `registerUser`, `fetchCurrentUser`, `fetchUsers`, `updateUser` | `logout` |
| `product` | `items` y `totalPages` (catálogo), `page` y `filters`, `selected` (detalle), `sellerItems` (publicaciones) | `fetchProducts`, `fetchProductById`, `fetchSellerProducts`, `createProduct`, `uploadProductImage`, `updateProduct`, `disableProduct` | `setPage`, `setFilters` |
| `cart` | `items`, `total` | `fetchCart`, `addToCart`, `removeOneFromCart`, `removeFromCart` | — |
| `order` | `items` (compras) | `fetchOrders`, `checkoutOrders` | — |
| `category` | `items` | `fetchCategories`, `createCategory` | — |

Todos los slices siguen la misma estructura:

- **`initialState`** con los datos, `loading` y `error`.
- **Thunks** con `createAsyncThunk` y `axios` (`async`/`await`). Los que necesitan sesión reciben el token como parámetro, por ejemplo `dispatch(fetchOrders(token))` o `dispatch(addToCart({ token, productId, quantity }))`.
- **`extraReducers`** con los casos `pending` (activa `loading`), `fulfilled` (guarda los datos) y `rejected` (guarda el mensaje de error).
- **Listas sin mutar:** las altas se agregan con spread (`[...state.items, nuevo]`), las ediciones reemplazan el elemento buscado con `findIndex` y las bajas usan `filter`.

**Acciones compartidas entre slices.** Algunos slices reaccionan a acciones de otros con `addCase`:

| Acción | Quién reacciona | Qué hace |
|---|---|---|
| `checkoutOrders.fulfilled` | `cart` | Vacía el carrito después de comprar |
| `checkoutOrders.fulfilled` | `product` | Descuenta el stock comprado en el catálogo, el detalle y las publicaciones |
| `disableProduct.fulfilled` | `cart` | Saca del carrito un producto que se acaba de pausar |
| `logout` | `cart`, `order`, `product` | Borra los datos del usuario que cerró sesión |

**Carga en los componentes.** Cada componente pide sus datos al montarse con un `useEffect` que solo hace `dispatch`. Por ejemplo, el `Navbar` carga el usuario logueado y el carrito cuando cambia el token. Las compras y las publicaciones del vendedor se piden una sola vez por sesión (banderas `loaded` y `sellerItemsLoaded`).

---

## Rutas

| Ruta | Vista | Quién la ve | Descripción |
|---|---|---|---|
| `/` y `/home` | `Home` | Todos | Banner principal con un producto destacado |
| `/products` | `Products` | Todos | Catálogo con búsqueda, filtros, orden y paginación |
| `/products/:id` | `Product` | Todos | Detalle de una figura |
| `/login` | `Login` | Todos | Inicio de sesión |
| `/register` | `Register` | Todos | Registro de cuenta (comprador o vendedor) |
| `/profile` | `Profile` | Con sesión | Datos de la cuenta |
| `/profile/orders` | `Orders` | Con sesión | Historial de compras con búsqueda, filtros y paginación |
| `/sell` | `Sell` | Vendedores y administradores | Publicar figuras (el admin también crea categorías) |
| `/sell/publications` | `SellerPublications` | Vendedores y administradores | Administrar publicaciones activas y desactivadas |
| `/admin` | `Admin` | Administradores | Gestión de usuarios y permisos |
| `/how-to-buy` | `HowToBuy` | Todos | Guía de compra |
| `/contact` | `Contact` | Todos | Formulario de contacto (local, no llama al backend) |
| cualquier otra | `NotFound` | Todos | Página 404 |

Las rutas que exigen sesión redirigen a `/login` si no hay token.

---

## Roles y permisos

| Rol | Puede |
|---|---|
| **Visitante** | Ver el catálogo y los detalles, buscar y filtrar |
| **Comprador** (`BUYER`) | Lo anterior + carrito, compras y perfil |
| **Vendedor** (`SELLER`) | Lo de comprador + publicar y gestionar sus figuras |
| **Administrador** (`ADMIN`) | Lo de vendedor + gestionar las publicaciones de todos, crear categorías y cambiar el rol de los usuarios |

El menú muestra **Vender** solo a vendedores y administradores, y **Admin** solo a administradores. Los permisos los asigna el administrador desde `/admin`. El backend también controla los permisos: si alguien pide algo que su rol no permite, responde *"No tenés permisos para realizar esta acción."*

---

## Funcionalidades

### Gestión de usuarios
- **Registro** con usuario, nombre, apellido, email, contraseña (con confirmación validada en el front) y tipo de cuenta **Comprador** o **Vendedor**.
- **Login** con email *o* nombre de usuario y contraseña. El token (JWT) se guarda en Redux (`state.user.token`).
- **Usuario logueado:** se obtiene con `GET /users/me`, así que no hace falta decodificar el token en el frontend.
- **Perfil:** el usuario ve y edita sus datos. Al editarlos, el backend devuelve un token nuevo, que reemplaza al anterior en Redux.
- **Contraseñas:** mínimo de 8 caracteres, tanto al registrarse como al cambiarla desde el perfil. Para cambiarla hay que ingresar también la contraseña actual.
- **Administración** (`/admin`): el administrador ve todos los usuarios y cambia su rol. Su propia cuenta aparece bloqueada para no quedarse sin acceso.

### Catálogo (`Catalog`)
- Productos **paginados** desde el backend (12 por página).
- **Búsqueda** por nombre, **filtro por categoría** (disponible también sin iniciar sesión) y **rango de precio** (se compara con el precio sin descuento). Se aplican juntos con el botón *Buscar* o Enter, y *Limpiar* los borra. También se puede buscar desde el **Navbar**.
- **La página y los filtros se guardan en Redux:** si el usuario entra a un producto y vuelve, el catálogo sigue en el mismo lugar.
- **Orden por precio** sobre la página actual; las figuras agotadas quedan al final.
- Cada tarjeta muestra imagen (en blanco y negro, toma color al pasar el mouse), categoría, nombre, precio en pesos argentinos, descuento (con el precio original tachado), etiqueta **Agotada** y cuántas unidades hay de esa figura en tu carrito.

### Detalle de producto (`ProductDetail`)
Galería con miniaturas, categoría, precio con descuento, stock, descripción y vendedor. Selector de cantidad limitado por el stock. Si la figura está agotada, o si ya tenés en el carrito todo el stock disponible, queda indicado y no se puede agregar.

### Carrito y compra (`CartModal`)
- Agregar desde el catálogo o el detalle (sin sesión lleva al login). Antes de mandar el pedido se controla que no se supere el stock.
- En el carrito: sumar, restar y quitar productos, con la **miniatura** de cada figura y el **total calculado automáticamente**.
- **Checkout en 3 pasos** (Carrito → Tus datos → Listo):
  - Se elige la forma de entrega y el **medio de pago**, con un formulario simulado para cada uno: datos de la tarjeta (con formato automático y cuotas), datos de la transferencia o DNI para pagar en efectivo. Los datos se validan en el front y **no se envían ni se guardan**.
  - El backend valida el stock, lo descuenta y devuelve la orden.

### Mis compras (`UserOrders`)
Historial de compras con búsqueda por número de orden o fecha, filtros por medio de pago y forma de entrega, orden por fecha o monto, y paginación (6 por página).

### Panel del vendedor (`SellerPanel` y `SellerPublications`)
- **Publicar** (`/sell`) una figura con nombre, categoría, precio, stock, descuento, descripción y **una o más fotos** (hay que elegirlas juntas en la misma ventana con Ctrl o Shift). Las fotos se suben de a una, en el orden en que se eligieron, y la primera es la que se ve en el catálogo.
- **Administrar publicaciones** (`/sell/publications`):
  - Pestañas **Activas** y **Desactivadas**, con búsqueda, filtro por categoría, orden y paginación (6 por página).
  - **Modificar** nombre, descripción, precio, stock y descuento. Se valida en el front que el nombre y la descripción no estén vacíos, que el precio sea mayor a 0, que el stock no sea negativo y que el descuento esté entre 0 y 99.
  - **Desactivar** una publicación (baja lógica, que también la saca de los carritos) y **volver a publicarla**.
- El **administrador** ve las publicaciones de todos los vendedores (con el `@usuario` de cada uno) y además puede **crear categorías**.

### Protección contra exceso de solicitudes
Si el backend responde **429** (demasiadas solicitudes en poco tiempo), el interceptor de axios (`RateLimitGuard`) avisa a `ProtectionScreen`, que reemplaza la página por una pantalla de **"Game Over"** con una cuenta regresiva. Los segundos de espera salen del header `Retry-After` o del campo `segundosEspera` de la respuesta. Al terminar, la app vuelve con la sesión intacta, porque el store de Redux no se toca.

### Otras pantallas
Banner del Home con el primer producto, *Cómo comprar*, *Contacto* y una página **404**.

---

## Integración con el backend

Los pedidos al backend están todos en los thunks de los slices, hechos con **axios**. La URL base está definida como constante en cada slice:

```js
const URL = 'http://localhost:8080';
```

Si cambia, se reemplaza `http://localhost:8080` en todo el proyecto con buscar y reemplazar.

Los pedidos que requieren sesión mandan el token en el header:

```js
{ headers: { Authorization: `Bearer ${token}` } }
```

Endpoints que consume el frontend:

| Método | Endpoint | Para qué |
|---|---|---|
| `POST` | `/api/v1/auth/login` · `/api/v1/auth/register` | Iniciar sesión y registrarse (devuelven `accessToken`) |
| `GET` | `/users/me` | Datos del usuario logueado |
| `GET` | `/users` | Listar usuarios (solo administrador) |
| `PATCH` | `/users/{id}` | Editar el perfil y cambiar roles (devuelve `{ user, accessToken }`) |
| `GET` | `/products` (con `page`, `size`, `keyword`, `categoryId`, `minPrice`, `maxPrice`) | Catálogo paginado y filtrado |
| `GET` | `/products/{id}` | Detalle de una figura |
| `GET` | `/products/seller` | Publicaciones del vendedor (todas si es administrador), incluidas las desactivadas |
| `POST` · `PATCH` · `PUT` | `/products` · `/products/{id}` | Publicar, modificar, desactivar y volver a publicar |
| `POST` | `/images` | Subir una foto de un producto (devuelve el `id` de la imagen) |
| `GET` | `/images/view/{id}` | Ver una imagen |
| `GET` · `POST` | `/categories` | Listar categorías (público) y crearlas (administrador) |
| `GET` | `/carts` | Carrito del usuario (cada ítem trae el `imageId` de su miniatura) |
| `POST` · `DELETE` | `/cartItems` · `/cartItems/product/{id}` · `/cartItems/product/one/{id}` | Agregar, quitar y restar unidades |
| `POST` · `GET` | `/orders/checkout` · `/orders` | Comprar y ver el historial |

### Manejo de errores
Cada thunk usa la opción `serializeError` de `createAsyncThunk`, que convierte el error de axios en el mensaje que se guarda en `state.<slice>.error`. El mensaje sale, en este orden, de:
1. el campo `message` que manda el backend (por ejemplo, *"La contraseña actual es incorrecta."* o *"No hay suficiente stock de ..."*);
2. *"No pudimos conectarnos con el servidor. Revisá que esté activo."*, si el servidor no responde;
3. el mensaje de axios, si no hay ninguno de los anteriores.

Los componentes muestran ese mensaje en pantalla. Algunas validaciones se hacen antes de mandar el pedido (stock, datos de pago, contraseña corta, campos de una publicación); en esos casos el mensaje es propio del front.

---

## Qué necesita el backend

- **CORS** permitido desde `http://localhost:5173`, también en las respuestas 429 del limitador de solicitudes.
- **`GET /users/me`** para obtener el usuario logueado.
- **`GET /categories` público** (sin sesión), para que el catálogo se pueda filtrar por categoría sin iniciar sesión. Crear, modificar y borrar categorías sigue siendo solo del administrador.
- **El `imageId` en cada ítem del carrito** (`CartItemResponse`), para las miniaturas del carrito.
- **`POST /images` devolviendo el `id`** de la imagen creada.
- **`spring.web.error.include-message=always`** en el `application.properties`, para que el front muestre los mensajes de error del backend, y **`spring.web.error.include-stacktrace=never`**, para no exponer detalles internos.
- **Límite de archivos:** `spring.servlet.multipart.max-file-size=10MB` y `spring.servlet.multipart.max-request-size=30MB`, para poder subir fotos de más de 1 MB.
- **La base `marketplace` creada** en MySQL antes de arrancar, y `spring.jpa.hibernate.ddl-auto=update` para conservar los datos entre reinicios.

---

## Decisiones y limitaciones conocidas

- **La sesión no sobrevive a una recarga.** Por consigna de esta entrega no se usa almacenamiento local: el token vive solo en Redux, en memoria. Navegar con los links de la app mantiene la sesión, pero recargar la página (F5), escribir una URL a mano o abrir otra pestaña obliga a iniciar sesión de nuevo.
- **Desactivar una publicación es una baja lógica:** la figura sale del catálogo y de los carritos, pero se conserva para no romper el historial de compras. Su nombre queda ocupado. El vendedor puede volver a publicarla desde la pestaña *Desactivadas*.
- **Las compras y las publicaciones se cargan una vez por sesión.** Los cambios propios se ven al instante, pero si otro usuario compra una figura de un vendedor, el stock que ve ese vendedor en su panel se actualiza al volver a iniciar sesión.
- **Nombres de figuras:** el backend rechaza crear una figura con un nombre que ya existe (incluidas las desactivadas). Al editar, el panel avisa si el nombre coincide con otra de tus figuras (o con cualquier otra, si sos administrador).
- **Límite de solicitudes:** el backend limita la cantidad de pedidos por IP (10 por minuto en login y registro; 40 cada 10 segundos en el resto). Si se supera, aparece la pantalla de "Game Over" unos segundos.
- **`npm run lint` marca avisos `react-hooks/set-state-in-effect`.** Es una regla nueva de `eslint-plugin-react-hooks` 7 que marca actualizar estado dentro de un `useEffect`, el patrón que se usa en la materia. No afecta el funcionamiento, y la configuración del linter no se modifica.
