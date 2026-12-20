import React from 'react';
import { View } from 'react-native';
import { Text } from '../../components/common/Text';
import { useGarageStore } from '../../store/garageStore';
import { carSubtitle, carTitle } from '../../utils/carInfo';

type Props = {
  vehicleId: string;
};

/** The navigation bar has a fixed height, so its text grows less. */
const HEADER_MAX_SCALE = 1.3;

export function VehicleHeaderTitle({ vehicleId }: Props) {
  const vehicle = useGarageStore(s => s.vehicles.find(v => v.id === vehicleId));

  if (!vehicle) {
    return null;
  }

  return (
    <View>
      <Text
        variant="subtitle"
        numberOfLines={1}
        maxFontSizeMultiplier={HEADER_MAX_SCALE}
      >
        {carTitle(vehicle)}
      </Text>
      <Text
        variant="caption"
        tone="muted"
        numberOfLines={1}
        maxFontSizeMultiplier={HEADER_MAX_SCALE}
      >
        {[carSubtitle(vehicle), vehicle.plate].filter(Boolean).join(' · ')}
      </Text>
    </View>
  );
}
