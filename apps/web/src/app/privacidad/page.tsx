import { LegalPage, businessName } from "../../components/legal";

export const metadata = { title: "Política de privacidad" };
export const dynamic = "force-dynamic";
export default function Page() {
  const name = businessName();
  return (
    <LegalPage
      title="Política de privacidad"
      other={{ href: "/condiciones", label: "Condiciones del servicio" }}
      intro={`Aquí explicamos qué datos personales trata ${name}, para qué los usa y qué derechos tienes. Está escrita con el Reglamento general de protección de datos (RGPD) y la Ley Orgánica 3/2018 en mente.`}
      sections={[
        {
          title: "Quién es el responsable",
          body: [
            `El responsable del tratamiento es ${name}, intermediario de seguros: [razón social], NIF [NIF], domicilio en [dirección completa]. Puedes escribirnos a [correo de contacto de privacidad].`,
            "Si hemos nombrado un delegado de protección de datos, su contacto es [contacto del delegado, o «no aplica»].",
          ],
        },
        {
          title: "Qué datos tratamos",
          body: [
            [
              "Datos de la cuenta: nombre, correo electrónico y contraseña (guardada de forma cifrada).",
              "Datos del presupuesto y del contrato: los que indicas en el formulario (por ejemplo fechas, destino y tipo de trabajo) y el importe.",
              "Datos de pago: el importe, la fecha y la forma de pago. Nunca guardamos el número de tu tarjeta.",
              "Datos de siniestros y mensajes: lo que cuentas en cada conversación y los documentos que adjuntas.",
              "Datos técnicos mínimos para que la sesión funcione y para la seguridad del servicio.",
            ],
            "No te pedimos categorías especiales de datos, como los de salud. Si un siniestro te lleva a compartirlos, usaremos solo lo necesario para gestionarlo.",
          ],
        },
        {
          title: "Para qué y con qué base legal",
          body: [
            [
              "Presupuestar, contratar y gestionar tu seguro: es necesario para la relación contigo (artículo 6.1.b del RGPD).",
              "Tramitar siniestros y atender tus consultas: es necesario para esa misma relación.",
              "Enviarte avisos sobre tu contrato, tu pago o tus conversaciones: forman parte del servicio contratado.",
              "Cumplir obligaciones legales de intermediación de seguros, fiscales y de prevención del fraude (artículo 6.1.c).",
              "Mantener la seguridad y mejorar el servicio con datos agregados: interés legítimo (artículo 6.1.f).",
            ],
            "No usamos tus datos para decisiones automatizadas con efectos jurídicos ni para publicidad de terceros.",
          ],
        },
        {
          title: "Cuánto tiempo los conservamos",
          body: [
            "Mientras mantengas tu cuenta y durante los plazos en los que podamos tener responsabilidades legales. Después, los bloqueamos y los borramos. Plazo orientativo: [plazo, por ejemplo cinco años desde el fin del contrato].",
          ],
        },
        {
          title: "Con quién los compartimos",
          body: [
            "Solo con quien hace falta para prestarte el servicio:",
            [
              "Las aseguradoras con las que se contrata tu póliza: [nombres].",
              "Proveedores que nos prestan servicios con un contrato de encargado del tratamiento: alojamiento [proveedor], envío de correo [por ejemplo Resend, si está activado] y cobro de pagos [por ejemplo Stripe, si está activado].",
              "Administraciones, jueces y autoridades cuando una ley nos obliga.",
            ],
            "Si algún proveedor trata datos fuera del Espacio Económico Europeo, lo hacemos con garantías adecuadas, como las cláusulas contractuales tipo de la Comisión Europea.",
          ],
        },
        {
          title: "Tus derechos",
          body: [
            "Puedes pedirnos acceso, rectificación, supresión, oposición, limitación del tratamiento y portabilidad de tus datos, y retirar un consentimiento cuando lo hayas dado. Escríbenos a [correo de contacto de privacidad] indicando qué quieres; te responderemos en un mes como máximo.",
            "Si crees que no hemos tratado bien tus datos, puedes reclamar ante la Agencia Española de Protección de Datos (aepd.es).",
          ],
        },
        {
          title: "Cookies y almacenamiento",
          body: [
            "Usamos solo lo imprescindible: una cookie para mantener tu sesión iniciada y una preferencia para recordar si prefieres el tema claro u oscuro. No usamos cookies de publicidad ni de seguimiento de terceros.",
          ],
        },
        {
          title: "Seguridad",
          body: [
            "Cada cliente solo ve sus propios contratos y conversaciones, las contraseñas se guardan cifradas y el acceso del equipo depende de su función. Aun así, ningún sistema es infalible: si hubiera una brecha que te afecte, te lo diremos como exige la ley.",
          ],
        },
        {
          title: "Cambios en esta política",
          body: [
            "Si la cambiamos de forma relevante, te lo avisaremos en el servicio o por correo. Fecha de la última revisión: [fecha].",
          ],
        },
      ]}
    />
  );
}
