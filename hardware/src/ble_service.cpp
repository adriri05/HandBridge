#include "ble_service.h"
#include <Arduino.h>
#include <NimBLEDevice.h>

static const char* BLE_NOMBRE = "HandBridge";
static const char* BLE_SERVICE_UUID = "b1a5e000-4f6c-4c1e-9a3b-0d7f5c2e8a11";
static const char* BLE_CHAR_UUID = "b1a5e001-4f6c-4c1e-9a3b-0d7f5c2e8a11";

static NimBLEServer *servidorBLE = nullptr;
static NimBLECharacteristic *caracteristicaBLE = nullptr;
static bool bleConectadoAntes = false;

void iniciarBLE() {
  NimBLEDevice::init(BLE_NOMBRE);
  servidorBLE = NimBLEDevice::createServer();
  NimBLEService *servicio = servidorBLE->createService(BLE_SERVICE_UUID);
  caracteristicaBLE = servicio->createCharacteristic(BLE_CHAR_UUID, NIMBLE_PROPERTY::NOTIFY);
  servicio->start();

  NimBLEAdvertising *publicidad = NimBLEDevice::getAdvertising();
  publicidad->addServiceUUID(BLE_SERVICE_UUID); // la web filtra por este servicio
  publicidad->setScanResponse(true);            // el nombre va en la scan response
  publicidad->start();
}

bool bleHayCliente() {
  return servidorBLE != nullptr && servidorBLE->getConnectedCount() > 0;
}

// El texto es UTF-8 (p. ej. "Baño"); entra en los 20 bytes del MTU por defecto.
void notificarBLE(char tipo, const char* valor) {
  if (caracteristicaBLE == nullptr || !bleHayCliente()) return;
  char buffer[24];
  int n = snprintf(buffer, sizeof(buffer), "%c:%s", tipo, valor);
  if (n <= 0) return;
  caracteristicaBLE->setValue((const uint8_t*)buffer, n);
  caracteristicaBLE->notify();
}

void actualizarBLE(const char* orientacionActual) {
  bool conectado = bleHayCliente();
  if (!conectado && !NimBLEDevice::getAdvertising()->isAdvertising()) {
    NimBLEDevice::getAdvertising()->start();
  }
  if (conectado && !bleConectadoAntes && orientacionActual != nullptr && orientacionActual[0] != '\0') {
    notificarBLE('O', orientacionActual);
  }
  bleConectadoAntes = conectado;
}
