export const proofAttempts = [
  {
    id: "duplicates",
    title: "Envía dos veces la misma solicitud",
    attempt:
      "Repetir exactamente el envío; después cambiar una respuesta con el mismo identificador.",
    outcome: "Quedó 1 solicitud; la copia se rechazó.",
    limit: "Reintentos uno tras otro; no es una prueba de carga.",
  },
  {
    id: "permissions",
    title: "Intenta actuar sin permiso",
    attempt:
      "Cliente B lee y acepta lo de A; el equipo acepta por A; A intenta publicar y crear una nota interna.",
    outcome: "5 intentos denegados; nada cambió.",
    limit:
      "Sesiones reales dentro del servidor; las peticiones HTTP se prueban aparte.",
  },
  {
    id: "atomicity",
    title: "Haz que el pago falle a mitad",
    attempt:
      "Aceptar con un adaptador de pago que falla; reintentar normalmente y repetir la aceptación.",
    outcome:
      "El fallo no dejó nada a medias; el reintento creó 1 acuerdo y 1 pago.",
    limit: "Fallo simulado; no interviene ningún proveedor de pagos.",
  },
  {
    id: "concurrency",
    title: "Guarda desde dos pestañas",
    attempt:
      "Dos pestañas parten de la misma revisión; la primera guarda y la segunda guarda y publica su revisión antigua.",
    outcome:
      "Se conservó lo guardado primero; la revisión antigua no se guardó ni se publicó.",
    limit: "Dos sesiones del propietario, una tras otra; no simultáneas.",
  },
  {
    id: "history",
    title: "Cambia un precio ya aceptado",
    attempt:
      "Aceptar a 139 €, publicar 159 €, intentar editar el presupuesto aceptado directamente y pedir otro nuevo.",
    outcome:
      "El precio aceptado se conservó; el presupuesto nuevo usa la nueva tarifa.",
    limit: "Solo presupuesto, acuerdo y pago de bicicleta.",
  },
] as const;
