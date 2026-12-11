import type { MatterAccessory, MatterAPI } from 'homebridge';
import type { MutableEndpoint } from '@matter/node' with { 'resolution-mode': 'import' };
import type { ColorControl } from '@matter/main/clusters' with { 'resolution-mode': 'import' };
import { behaviorClass } from './matterLevelControl';

type ColorServer = MatterAPI['deviceTypes']['ExtendedColorLight']['behaviors']['colorControl'];

/** Native transition commands accepted by the companion SmartThings Edge driver. */
export interface ColorWrites {
  temperature: (mireds: number, time: number) => Promise<void>;
  hueSaturation: (hue: number, saturation: number, time: number) => Promise<void>;
  color: (x: number, y: number, time: number) => Promise<void>;
  hue: (hue: number, direction: ColorControl.Direction, time: number, enhanced: boolean) => Promise<void>;
  saturation: (saturation: number, time: number) => Promise<void>;
  stop: () => Promise<void>;
}

/**
 * Connect the native Matter server directly to one physical Zigbee command.
 * Homebridge's generic color wrapper calls the individual hue/saturation hooks
 * after the combined hook; that would restart a real lamp transition twice.
 */
export function withSmartThingsColorControl(endpoint: MatterAccessory['deviceType'], writes: ColorWrites,
  hasColor: boolean, nativeTransitions = true): MutableEndpoint {
  const type = endpoint as MutableEndpoint;
  let ColorControlServer = type.behaviors.colorControl as ColorServer;
  if (hasColor) {
    // `with` selects the whole feature set; it does not append to the existing one.
    ColorControlServer = ColorControlServer.with('HueSaturation', 'Xy', 'ColorTemperature') as unknown as ColorServer;
  }
  const LocalBehavior = behaviorClass(ColorControlServer);

  class SmartThingsColor extends LocalBehavior {
    static override readonly id = 'smartThingsColorTransition';

    get commands(): ColorWrites {
      return writes;
    }
  }

  class SmartThingsColorControl extends ColorControlServer {
    override async moveToColorTemperatureLogic(mireds: number, time: number): Promise<void> {
      await this.agent.get(SmartThingsColor).commands.temperature(mireds, time);
      await super.moveToColorTemperatureLogic(mireds, time);
    }

    override async moveToHueAndSaturationLogic(hue: number, saturation: number, time: number): Promise<void> {
      await this.agent.get(SmartThingsColor).commands.hueSaturation(hue, saturation, time);
      // Call the base methods directly so the physical write happens only once.
      await super.moveToHueLogic(hue, 0, time, false);
      await super.moveToSaturationLogic(saturation, time);
    }

    override async moveToColorLogic(x: number, y: number, time: number): Promise<void> {
      await this.agent.get(SmartThingsColor).commands.color(x, y, time);
      await super.moveToColorLogic(x, y, time);
    }

    override async moveToHueLogic(hue: number, direction: ColorControl.Direction, time: number,
      enhanced = false): Promise<void> {
      await this.agent.get(SmartThingsColor).commands.hue(hue, direction, time, enhanced);
      await super.moveToHueLogic(hue, direction, time, enhanced);
    }

    override async moveToSaturationLogic(saturation: number, time: number): Promise<void> {
      await this.agent.get(SmartThingsColor).commands.saturation(saturation, time);
      await super.moveToSaturationLogic(saturation, time);
    }
  }

  class NativeTransitionColorControl extends SmartThingsColorControl {
    override async stopMoveStepLogic(): Promise<void> {
      await this.agent.get(SmartThingsColor).commands.stop();
      await super.stopMoveStepLogic();
    }

    // The stock server simulates these commands in Matter state. Until the
    // companion driver can forward them, fail instead of moving only the UI.
    override moveHueLogic(): never {
      throw new Error('Continuous hue movement is not supported');
    }

    override stepHueLogic(): never {
      throw new Error('Relative hue movement is not supported');
    }

    override moveSaturationLogic(): never {
      throw new Error('Continuous saturation movement is not supported');
    }

    override stepSaturationLogic(): never {
      throw new Error('Relative saturation movement is not supported');
    }

    override moveColorLogic(): never {
      throw new Error('Continuous XY movement is not supported');
    }

    override stepColorLogic(): never {
      throw new Error('Relative XY movement is not supported');
    }

    override moveColorTemperatureLogic(): never {
      throw new Error('Continuous color temperature movement is not supported');
    }

    override stepColorTemperatureLogic(): never {
      throw new Error('Relative color temperature movement is not supported');
    }
  }

  return type.with(SmartThingsColor, nativeTransitions ? NativeTransitionColorControl : SmartThingsColorControl);
}
