#!/usr/bin/env bash
# Crea la máquina virtual de BusTicket en Azure. Ejecútelo en Azure Cloud Shell (Bash).
# Ejemplo:  DNS=busticket-grupo5 bash crear-vm.sh
set -euo pipefail
GRUPO="${GRUPO:-rg-busticket}"
REGION="${REGION:-eastus}"
VM="${VM:-vm-busticket}"
TAMANO="${TAMANO:-Standard_B2ms}"   # 2 vCPU / 8 GB: SQL Server + Keycloak + Redis + API
DNS="${DNS:?Defina DNS con una etiqueta única, por ejemplo DNS=busticket-grupo5}"

echo "1/3 Grupo de recursos $GRUPO en $REGION"
az group create --name "$GRUPO" --location "$REGION" --output none

echo "2/3 Máquina virtual Ubuntu 24.04 ($TAMANO)"
az vm create --resource-group "$GRUPO" --name "$VM" --image Ubuntu2404 --size "$TAMANO" \
  --admin-username azureuser --generate-ssh-keys --os-disk-size-gb 64 \
  --public-ip-sku Standard --public-ip-address-dns-name "$DNS" --output table

echo "3/3 Puertos 80 (HTTP) y 443 (HTTPS) en el grupo de seguridad de red"
az vm open-port --resource-group "$GRUPO" --name "$VM" --port 80,443 --priority 1010 --output none

FQDN="$DNS.$REGION.cloudapp.azure.com"
echo
echo "Listo. Nombre público: $FQDN"
echo "Conéctese con:  ssh azureuser@$FQDN"
