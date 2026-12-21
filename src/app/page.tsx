import { OrderPageView } from "@/components/order/OrderPageView";

/**
 * Страница заявки. При серверном рендере и первом открытии всегда
 * показывается исходный сценарий; URL-параметр ?scenario=... применяется
 * на клиенте после монтирования (см. useScenario).
 */
export default function Page() {
  return <OrderPageView />;
}
