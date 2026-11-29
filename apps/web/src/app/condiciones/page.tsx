import { LegalPage, businessName } from "../../components/legal";

export const metadata = { title: "Condiciones del servicio" };
export const dynamic = "force-dynamic";
export default function Page() {
  const name = businessName();
  return (
    <LegalPage
      title="Condiciones del servicio"
      other={{ href: "/privacidad", label: "Política de privacidad" }}
      intro={`Estas condiciones regulan el uso de la web y del área de cliente de ${name}, donde puedes pedir presupuestos, contratar seguros, comunicar siniestros y hablar con el equipo. Al crear una cuenta o contratar, las aceptas.`}
      sections={[
        {
          title: "Quiénes somos",
          body: [
            `${name} es un intermediario de seguros: [razón social], NIF [NIF], domicilio en [dirección completa], inscrito en el registro de la Dirección General de Seguros y Fondos de Pensiones con la clave [clave de inscripción]. Dispone de seguro de responsabilidad civil profesional [datos de la póliza].`,
            `Como intermediario, ${name} te ofrece y gestiona seguros, pero la aseguradora es quien asume el riesgo. El nombre de la aseguradora y las condiciones de cada producto figuran en tu presupuesto y en tu contrato.`,
          ],
        },
        {
          title: "Tu cuenta",
          body: [
            "Para contratar necesitas una cuenta con datos verdaderos y actuales. Eres responsable de guardar tu contraseña y de lo que se haga con tu cuenta. Avísanos si crees que alguien más puede acceder a ella.",
          ],
        },
        {
          title: "Presupuestos y contratación",
          body: [
            "Un presupuesto se calcula con los datos que nos das y con las tarifas publicadas en ese momento. Tiene un plazo de validez que aparece en pantalla. Si los datos cambian o caduca, hay que pedir otro.",
            "El contrato se perfecciona cuando aceptas el presupuesto y se registra el pago. Después, nuestro equipo revisa los datos y confirma la activación. Hasta que no se confirma, la cobertura no está en vigor [ajustar a la práctica real del negocio].",
            "Las condiciones aceptadas quedan guardadas tal como las aceptaste: un cambio posterior en el producto no modifica tu contrato.",
          ],
        },
        {
          title: "Precio y pago",
          body: [
            "Los precios se muestran en euros con los impuestos que correspondan. Se pagan por los medios que ofrezca el servicio [por ejemplo, tarjeta]. Tras el pago puedes descargar el recibo desde tu contrato.",
          ],
        },
        {
          title: "Cancelación y desistimiento",
          body: [
            "Puedes cancelar antes de que el contrato se active. Una vez activo, el derecho de desistimiento y las devoluciones dependen del tipo de seguro y de lo que diga la ley y el contrato [completar: plazo de 14 o 30 días según el producto, y exclusiones].",
          ],
        },
        {
          title: "Siniestros",
          body: [
            "Si ocurre algo cubierto, comunícalo desde tu área de cliente lo antes posible, con la fecha, el lugar y una descripción clara, y adjunta los documentos que pidamos. El equipo te responderá en la misma conversación. La decisión sobre la cobertura y el importe se basa en las condiciones de tu contrato.",
          ],
        },
        {
          title: "Uso adecuado",
          body: [
            "No uses el servicio para dar datos falsos, intentar un fraude, acceder a cuentas ajenas ni afectar su funcionamiento. Podemos suspender una cuenta si ocurre.",
          ],
        },
        {
          title: "Responsabilidad",
          body: [
            "Hacemos lo posible por que el servicio funcione de forma continua, pero puede haber interrupciones por mantenimiento o causas ajenas. No respondemos de daños que no deriven de nuestra actuación, salvo lo que la ley no permita limitar.",
          ],
        },
        {
          title: "Reclamaciones",
          body: [
            "Si no estás conforme, escríbenos a [correo de atención al cliente] o al servicio de atención al cliente: [datos]. Si no te satisface la respuesta, puedes acudir a la Dirección General de Seguros y Fondos de Pensiones.",
          ],
        },
        {
          title: "Ley aplicable",
          body: [
            "Estas condiciones se rigen por la ley española. Para cualquier conflicto, y si eres consumidor, podrás acudir a los juzgados de tu domicilio. Fecha de la última revisión: [fecha].",
          ],
        },
      ]}
    />
  );
}
