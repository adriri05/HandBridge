// Web Bluetooth transport. Requires HTTPS or localhost, and Chrome/Edge.
import { SERVICE_UUID, CHARACTERISTIC_UUID, DEVICE_NAME } from "../protocol.js";

export const bleSupported = typeof navigator !== "undefined" && "bluetooth" in navigator;

export function createBleTransport() {
  let messageCb = () => {};
  let statusCb = () => {};
  let device = null;
  let characteristic = null;
  let manualDisconnect = false;
  const decoder = new TextDecoder("utf-8");

  function handleNotification(event) {
    messageCb(decoder.decode(event.target.value));
  }

  // Referencia fija: si el navegador devuelve el mismo dispositivo en un connect()
  // posterior, addEventListener no duplica el listener.
  function handleDisconnected() {
    characteristic = null;
    if (!manualDisconnect) reconnect();
    else statusCb("disconnected");
  }

  async function openGatt() {
    const server = await device.gatt.connect();
    const service = await server.getPrimaryService(SERVICE_UUID);
    characteristic = await service.getCharacteristic(CHARACTERISTIC_UUID);
    characteristic.addEventListener("characteristicvaluechanged", handleNotification);
    await characteristic.startNotifications();
  }

  async function reconnect() {
    for (let attempt = 0; attempt < 5 && !manualDisconnect; attempt++) {
      statusCb("connecting");
      try {
        await openGatt();
        statusCb("connected");
        return;
      } catch {
        await new Promise((r) => setTimeout(r, 1000 * (attempt + 1)));
      }
    }
    if (!manualDisconnect) statusCb("disconnected");
  }

  return {
    name: "Bluetooth",
    async connect() {
      manualDisconnect = false;
      statusCb("connecting");
      try {
        const selected = await navigator.bluetooth.requestDevice({
          filters: [{ services: [SERVICE_UUID] }, { name: DEVICE_NAME }],
          optionalServices: [SERVICE_UUID],
        });
        device?.removeEventListener("gattserverdisconnected", handleDisconnected);
        device = selected;
        device.addEventListener("gattserverdisconnected", handleDisconnected);
        await openGatt();
        statusCb("connected");
      } catch (err) {
        statusCb("disconnected");
        // User dismissing the chooser is not an error worth surfacing.
        if (err.name !== "NotFoundError") throw err;
      }
    },
    async disconnect() {
      manualDisconnect = true;
      if (device?.gatt?.connected) device.gatt.disconnect();
      else statusCb("disconnected");
    },
    async write(text) {
      if (!characteristic) throw new Error("El guante no está conectado.");
      if (!characteristic.properties.write) {
        throw new Error("Este guante no admite calibrar desde la web. Actualiza su firmware.");
      }
      await characteristic.writeValueWithResponse(new TextEncoder().encode(text));
    },
    onMessage(cb) {
      messageCb = cb;
    },
    onStatus(cb) {
      statusCb = cb;
    },
  };
}
