
<p align="center">

<img src="https://github.com/homebridge/branding/raw/master/logos/homebridge-wordmark-logo-vertical.png" width="150">

</p>

# SmartThings Local for Homebridge

Connect SmartThings devices to Apple Home through Homebridge. The plugin can read state, send commands and receive events through a compatible local SmartThings hub. On Homebridge 2.1 or later it can also publish supported devices to Google Home over Matter.

## Install the beta

```sh
npm install -g homebridge-smartthings-local@beta
```

Open the plugin settings in Homebridge UI and add a SmartThings API access token. Start with [cloud configuration](#how-to-configure), then enable [local hub access](#local-hub-reads) and [Matter](#publish-devices-to-google-home-with-matter) as needed.

### Upgrade from `homebridge-smartthings-veon`

Back up Homebridge, then remove the old package before enabling the beta. Restore your existing platform settings with `"platform": "HomeBridgeSmartThings"` if the UI removed the settings when uninstalling. Replace any explicit `homebridge-smartthings-veon` entries in the Homebridge `plugins` list or in a qualified platform name with `homebridge-smartthings-local`. Keep the existing child bridge username and storage if you want to retain the bridge's pairing.

## Beta changes

- Discover new local devices and add them to Apple Home and Matter without restarting Homebridge.
- Update Matter device availability from local SmartThings health events and reconcile it after reconnecting.
- Forward supported Matter color and brightness transitions to lights while preserving the distinction between changing a level and turning a light on.
- Refresh cached device profiles on demand after changing a SmartThings Edge driver.

This project is a fork of [iklein99/homebridge-smartthings](https://github.com/iklein99/homebridge-smartthings). The upstream release history follows.

## Fixed in version 1.5.20
* Fixed discovery of devices issue where some fans were set up as lights
## Fixed in version 1.5.19
* Handle multi component devices that don't have a "main" component supported by plugin
## Fixed in version 1.5.17
* Handle shades that don't support shadelevel but do support switchlevel.  FIXED
## Fixed in version 1.5.16
* Handle shades that don't support shadelevel but do support switchlevel
## New in version 1.5.15
* Support for optional capaiblities declaration
* AirConditionerService adds fan oscillation switch and optional mode switch only if supported by device's capabilitites
## New in version 1.5.14
* Support for air conditioners optional modes (i.e., Sleep, Speed, WindFree, WindFreeSleep)
* Stop logging warning if battery is low
* Issue with thermostat service making homebridge crash.  If we can't get a status from the thermostat we will return zero for temp to
avoid crash.
## Fixed in version 1.5.13
* Handle invalid response to "getLevel" call in lightservice.  There is a Zooz driver that 
does not return a valid response causing homebridge to fail.
## New in version 1.5.12
* Updated dependencies
## Fixed / New in version 1.5.11
* Added air conditioner support thanks to lucaponzanelli
* Fixed window shade support (wasn't showing up)
## Fixed in version 1.5.10
Fixed window shade support.  Added polling paramter for window shades,
'PollWindowShadesSeconds'
## Fixed in version 1.5.9
* Removed the check for the apostrophe as it caused more issues than solved.  With this change, if you try to add a device
that has a label like "bill's iphone" it may not get excluded, but it solves other issues.
* Update dependencies
## Fixed in version 1.5.7 - 1.5.8
* Issue in some cases where a device label is a number or some non-string type, there would be a failure when setting up the devices.
This occured after release 1.5.2.
## Fixed in version 1.5.6
* Handle missing device label (name)
## Fixed in version 1.5.5
* If smartthings returns an invalid status value on a sensor device, it will retry 5 times before removing the service.

## Fixed in version 1.5.4
Corrected status handling for mult-component devices.
## Fixed in version 1.5.3
* Fixed double push issue on buttons

## New in version 1.5.2
* Support for multi-component devices
* Support for buttons. Local hub events are delivered through SSE when `LocalHubEvents` is enabled.
<p>
IMPORTANT: Multi-button devices get loaded into the home app with the button numbers not always in the order that they
are on the device.  Also, some devices, like the Aeotec Fob Remote will show 1 more button than there are on the device.
This is because the device reports a main component with a button along with one component for each button.  You will find
that in this case, one of the buttons in the Home app acts as a master, so it will fire for any of the other buttons. 
</p>
<p>
In order to see which buttons are which, you can observe the animation in the Home app as you press buttons so you know how to set up
actions per button.
</p>

## Fixed in version 1.5.2
* Ignore device names with a single quote will not match with the device name coming in from SmartThings due to character code
conversion.  This has been fixed.
## Fixed in 1.4.23
* If a sensor service doesn't return a valid value, it will be removed from the device.
* Fixed some state update management in the Thermostat service.

## Fixed in 1.4.22
* Fixed some bugs with thermostat support.  Note that this one is a tough one to test with one thermostat.  Looking for ongoing 
feedback from everyone.

## Added in 1.4.21
* Added support for thermostats.

## Fixed in 1.4.20
* Will wait to request status update from Smartthings if a request is waiting.  In some instances more than one request
come around the same time resulting in redundant requests sent to smartthings while others are in progress.

## New in 1.4.19
* Added back support for Window Shades that support the "WindowShadeLevel" capability.

## Fixed in 1.4.16 / 1.4.17 / 1.4.18
* Fixed issue with some lights could not handle setting hue and saturation individually

## Fixed in 1.4.15
* Improvements to timing issued resulting in switch status flip flopping after a command is sent.

## Fixed in 1.4.14
* Fixed an issue where a valve wasn't detected unless it has a switch capability
* Fixed issue where switches and other items momentarily switch back to previous state when activated.

## Fixed in 1.4.13
* Support for certain multi-component accessories
* Fixed fan support for fans that don't support SwitchLevel

## New in 1.4.12
* Support for CO detector
* Support for Valves (as irrigation valves)

## New in 1.4.11
* Smoke detector support
* The plugin is now verfied!
* Added funding link in homebridge

## Fixed in 1.4.10
* Error messages when light sensor returns 0.  
* Error caused Homebridge to quit during startup
* Error when locks or doors were offline cuases Homebridge to fail.

## Fixed in 1.4.9
Will ignore (warning will be shown) if a battery is returning null.  Won't convert temp to celcius if it is being reported
to in celcius.
## New in 1.4.8
Support for Leak (water) detectors.
## New in 1.4.7
Rearchitecte plugin to handle multi service devices.  Changing the way services are added based on capabilities reported in 
Smartthings rather than the category, which may not be accurate and is an optional field.  

## Fixed in version 1.4.6
There was a timing issue that could cause a crash upon startup.

## Fixed in version 1.4.5
If a lock or door is controlled from Smartthings, the state in HomeKit would not update properly.

## Fixed in version 1.4.4
Delay in updating state right after a command was sent.

## New in version 1.4.3
Added contect sensor support.  Also will stop polling after 5 failures in a row, but restore after 10 minutes to try and reconnect
to a failed accessory.

## Updated in version 1.4.2
Lights now update dynamically as well.
## Updated in version 1.4.1
Switches are polled now, so updates will flow into home kit.  Also some refactoring of code to make more efficient when polling
devices with several associated characterstics / services.

## New in version 1.4.0
Support for PresenceSensor.  These sensors are mapped to Home Kit Occupancy Sensor.

## Fixed in version 1.3.4
If door lock is offline, it caused Homebridge to exit

## Fixed in version 1.3.3
If motion detector was offline, it resulted in an error that resulted in Homebridge exiting.

## Fixed in version 1.3.2
Motion detector was always returning motion after 1.3.1
## Fixed in version 1.3.1
If motion sensor becomes unresponsive, the plugin would cause Smartthings to restart.  This has been fixed.  

## New inf version 1.3.0
Support for motion sensors

## Fixed in version 1.2.2
Fixed type error

## Fixed in version 1.2.1
If a Smartthings switch is found, and it supports the 'switchLevel' capability, then treat it as a lightbulb.

## New in version 1.2.0
Added control of lights that support color control and/or color temperature.

## Fixed in version 1.1.14
Fixed another lock state issue.

## Fixed in version 1.1.13
Fixed lock state issues.

## New in version 1.1.12
Thanks to neegool, can now ignore devices.  To do this, add "IgnoreDevices" to your config file, which is an array of strings.

## New in version 1.1.11
Added continuous polling for garage doors.

## New in version 1.1.10
When polling lock, update target state.

## New in version 1.1.9
Will poll locks to continuously update.  Added a new optional config value "PollLocksSeconds" to control how frequently
we poll.  Default is 10 seconds.  A value of 0 will result in no polling.

## New in version 1.1.8

Added support for Window Shades that support the Window Shade Level command.

## New in verson 1.1.5

Added support for locks.

## Fixed in version 1.1.3

When getting an unexpected state from a garage door, throw a communications exception.

## New in version 1.1.1

Added the ability to specify locations to ignore.  The locations are the names you set in the Smartthings App.  See "How to configure" below to learn how to specify locations to ignore.

## Fixed in version 1.0.2

Config UI now works.  

## Device types supported

Currently, the following have been implemented, because that is what I have access to in my home.  Supports: Switch, Lightbulb, Fan,
Garage Door Opener, Locks and Window Shades that support the WindowShadeLevel command.

## How to configure

For a first test, [create a SmartThings personal access token](https://account.smartthings.com/tokens) with read and execute permissions for devices. Add List Locations (`r:locations`) if you filter by location. Newly created personal access tokens expire after 24 hours. Replace the cloud token in Homebridge when it expires. The plugin's local hub renewal does not refresh the cloud token. See [SmartThings authorization and permissions](https://developer.smartthings.com/docs/getting-started/authorization-and-permissions).

Configure the plugin in Homebridge UI, or add this entry to `platforms` in `config.json`.
<pre>
        {
            "name": "SmartThings Local",
            "AccessToken": "INSERT YOUR PERSONAL ACCESS TOKEN HERE",
            "BaseURL": "https://api.smartthings.com/v1",
            "platform": "HomeBridgeSmartThings",
            "IgnoreLocations": [
                 "My location 1",
                 "My location 2"
             ],
            "IgnoreDevices": [
                "Device to ignore 1",
                "Device to ignore 2"
            ]
       }
</pre>
The "IgnoreLocations" array may be omitted.  This array can be used to specify location names, as confogured in the Smartthings app.  All of the devices in these locations will be ignored and not added to Homebridge.  If you add any IgnoreLocations after you had previously started Homebridge with this plugin, those devices will be removed.  You may remove this section to have them added back in.  IMPORTANT: your API token must have the "r:locations" permission in order to ignore locations.<br>

You need to restart Homebridge when you make changes to this file.

### Local hub reads

`LocalHubTokenFile` is optional. Set it to the absolute path of a hub credentials JSON file on the machine running Homebridge. The file must be readable by the Homebridge process and contain the hub ID, host, access token and trusted certificate, using the keys `hubId`, `hubHost`, `access_token`, and `public_certificate`. Keep the file private; the hub token is a credential. The existing cloud `AccessToken` is still required and cannot be used as the hub token.

The beta expects an existing local hub token file. First-time Samsung Account sign-in and local hub credential provisioning require separate setup. Enable `LocalHubEvents` once local access is working. Enable `LocalHubAutoRenew` only when the Samsung Account credential file described below is in place.

With local reads enabled, the plugin combines the hub's local device ID list with device metadata cached in Homebridge storage. It requests the cloud catalog when cached metadata is unavailable or a discovered local ID is missing from the cache. If the cloud is unavailable, cached metadata and restored Homebridge accessories can still be used. Device status and health are requested from the hub when available, with cloud fallback. Commands for devices reported by the hub are sent once to its local API. If a local command fails or its outcome is uncertain, the plugin reports the failure without retrying the command in the cloud. Devices not reported by the hub may still require the cloud API for commands and state. Devices are not automatically removed solely because they are missing from a local or cached list; configured exclusions still apply.

After changing a device's Edge driver or profile, enable `RefreshDeviceMetadataOnStart` for one restart to refresh the cached cloud metadata. If the cloud refresh fails, the existing cache is retained. The setting can be turned off after a successful refresh.

Local reads and commands share a persistent, certificate-pinned HTTP/2 connection, with up to six concurrent requests. Commands waiting for capacity take priority over queued reads; requests already in flight finish normally. Commands for different devices can run concurrently, while commands for each device retain their order. The token file is read before every request, including requests on a reused connection. A changed hub destination or certificate creates a new verified connection; a closed connection is replaced for subsequent requests without replaying an interrupted command. The client closes its sessions when Homebridge shuts down.

Local network errors such as `ENETUNREACH`, `EHOSTUNREACH` and `ECONNREFUSED` produce one hub-level warning per outage. Further local requests fail immediately for 30 seconds; after that pause, the next request can reconnect. Failed probes extend the pause without repeating the warning. Local network failures are reported directly to HomeKit without increasing per-device failure counters or marking cached state fresh. The first successful local request reports the outage duration and starts state reconciliation. Requests rejected or interrupted during the outage are not automatically replayed. Certificate and API errors retain their separate handling.

An HTTP 403 response for a device's status, health or command triggers a background refresh of the hub's local device IDs. Only devices that returned 403 and are absent from the fresh local list are removed from the metadata cache and Homebridge. Concurrent failures share a refresh; failures during the 30-second cooldown are checked after it expires. If the local list is unavailable, cached devices are retained and the refresh is retried. Commands are never replayed by catalog refresh.

Some lights require a combined `setColor` command. Add their SmartThings device names or IDs to `SetColorDevices` to use it for hue and saturation changes. Other lights continue to use separate commands; the plugin does not retry an uncertain command.

For lamps known to the local hub, HomeKit brightness writes acknowledge the requested level immediately. The plugin sends brightness commands in order, replacing any unsent level with the latest one. While the latest level is pending, intermediate device events update the cached physical state without moving the HomeKit slider backwards. If the command fails or its level is not confirmed within two seconds of acceptance, the plugin reads the lamp's actual level once to reconcile it. Turning a lamp off cancels its unsent brightness and Adaptive Lighting writes.

Keep the second argument of local `setLevel(level, 0)` at zero. Apple Home sends successive brightness values during a slider gesture. Each value should take effect without starting a new fade on the lamp. Omitting the argument can use the lamp's default transition time, allowing a fade to overlap the next brightness or power command. In one Zigbee test, a rapid 100% → 50% → 2% → Off sequence left the lamp at 50% with its default fade. A repeat with zero transition time reached 2% and the lamp reported Off.

Apple Adaptive Lighting is exposed automatically for locally connected lights with both brightness and color-temperature capabilities when `LocalHubTokenFile` and `LocalHubEvents` are enabled. Enable the mode for each light in Apple Home. Temperature updates use only the local hub. Turn off SmartThings' own Circadian mode for the same lights to avoid competing schedules. The plugin checks that a light is on before sending an adaptive temperature and tries to distinguish its own events from manual color changes. This is Apple Adaptive Lighting, not the SmartThings Circadian flag; it requires Homebridge to be running and a Home hub to renew the schedule. Offline behavior and physical device behavior must be verified in the target installation.

### Publish devices to Google Home with Matter

On Homebridge 2.1 or later, enable Matter on the bridge that runs the SmartThings platform (the main bridge or its child bridge), then turn on **Publish SmartThings Devices over Matter** in the plugin settings (`"Matter": true` in its platform config). Restart Homebridge. If the bridge is not already paired, scan its **Matter** QR code in Google Home. An existing Matter pairing can discover the new devices through the same bridge. HomeKit publication stays available when HAP is enabled on the bridge.

The plugin exports on/off switches and outlets, lights with power, brightness, tunable white and color as applicable, and motion, contact, leak, temperature, humidity, light and air quality sensors. A sensor with several measurements can produce several Google Home devices. Ignore lists still apply. Devices that already use Matter can be paired directly with Google Home, and button remotes, appliances, and other unsupported controls are not exported. If the same device is already linked to Google Home through a different integration, the two tiles can coexist.

With Homebridge 2.4 or later, outlets that report SmartThings `powerMeter`, `voltageMeasurement` or `currentMeasurement` in W, V or A expose those readings through Matter. Outlets reporting `energyMeter` in kWh or Wh expose the device's accumulated energy through Matter. The plugin forwards the device counter, including any reset; it does not create a lifetime total or store consumption history. Display and history depend on the Matter controller.

Matter commands use the same SmartThings routing as HomeKit. The local event stream updates both protocols when available. While a published device has no event stream, the plugin refreshes its state periodically. The Matter and HAP pairings are independent; switching off this plugin's Matter option removes its Matter endpoints from the bridge.

For Zigbee lights using the companion `zigbee-matter-light` driver, Matter `MoveToLevel` is sent as a Zigbee level command without changing OnOff, including the requested transition and `ExecuteIfOff` option. `MoveToLevelWithOnOff` uses SmartThings `switchLevel.setLevel`. Devices without the companion level capability return an error for `MoveToLevel` instead of substituting a command that can turn on the light. A device's firmware determines whether it honors `ExecuteIfOff` while the output is off.


Hub tokens observed in this setup expire after approximately 24 hours. To renew automatically, set `LocalHubAutoRenew` to `true` and place `samsung-account-token.json` beside the hub token file. The directory must belong to the Homebridge user with mode `0700`; both files must be owned by that user with mode `0600`. The Samsung file contains the existing account access and refresh tokens and their expiry times. The plugin checks at startup and periodically, renewing the hub token when six hours or less remain. Renewal requires internet access and a successful local hub ping. The plugin reads the hub token file before each local request.

Samsung may rotate the refresh token. Only one host may own and renew a Samsung account credential; the local lock cannot coordinate copies on separate hosts. The renewed account credentials are saved before requesting a new hub token, and the previous hub token is retained until the new one passes the local ping. Do not restore an old backup over the current account credentials. If a refresh outcome is uncertain, the plugin stops further renewal and reports `RefreshOutcomeUnknown`; recovery requires establishing which credential is current or signing in again. Without a valid local token, local reads fall back to the cloud.

Set `LocalHubEvents` to `true` to receive local SSE device events for the discovered hub locations. The plugin stores subscription metadata alongside the hub token. A subscription explicitly imported as external is checked against the hub on each connection and is never modified, deleted, or automatically recreated. It reconnects after connection or token changes. The plugin fetches a state snapshot at startup and on SSE connection or reconnection. It does not poll device state periodically while SSE is connected. A HomeKit request for a characteristic can trigger an on-demand status read, subject to a short cache; snapshots and on-demand reads may fall back to the cloud. When SSE is disconnected, published Matter devices are refreshed as described above; other state can remain stale until an event, reconnection or a HomeKit request. Snapshot reconciliation never replays button presses. Events during an outage cannot be recovered unless the hub supplies them after reconnect; replay is not established. For a plugin-owned subscription, a 403 or 404 can trigger replacement after verifying local hub access, subject to a one-minute creation cooldown. A 403 before the observed four-hour lifetime is rechecked for at least 30 seconds; after that lifetime, replacement does not wait for the recheck. When locations change, the plugin updates the filter of a verified plugin-owned subscription; external subscriptions are never modified or replaced. If creating a subscription has an uncertain result, the plugin retains a pending marker and requires investigation instead of creating duplicates.

Local `DEVICE_HEALTH_EVENT` messages update device availability and the Matter `reachable` attribute. On reconnect, the plugin rereads health as well as state so that a missed event can be reconciled; it retains the previous availability if the health read fails. SmartThings determines when a disconnected device is marked offline, which can take several minutes. Events from unknown device IDs and local join events trigger a bounded, coalesced discovery of local IDs and any missing cloud metadata. The plugin also checks for additions after connecting to the event stream. Supported new devices are added to Homebridge and Matter without removing existing endpoints. If metadata remains unavailable, discovery is retried up to five times and can be triggered again by a later event or reconnect. A join event alone does not prove that a device is new, and the hub may not emit an immediately usable event for every addition.

**Observed SSE cycle (30–31 October 2026):** On one Homebridge installation running `25.6.97-local.3`, the event stream disconnected roughly four hours after successive replacement subscriptions were created. The saved subscription lookup then returned HTTP 403, and the plugin created a replacement and reconnected about 30–40 seconds later. Replacement and reconnect times in Europe/Oslo included 30 October 21:08:38 and 31 October 01:09:17, 05:09:52 and 09:10:28. Other, shorter disconnects also occurred. This is an observation, not an established four-hour subscription or connection TTL: the cause, the status of previous subscriptions, and whether they accumulate remain unknown. A 403 alone does not prove a subscription was deleted.

For plugin-owned subscriptions with a known creation time, the plugin starts creating a replacement after 3 hours 55 minutes, leaving a five-minute margin before the observed four-hour lifetime. The old stream stays open while creation is in progress; after the replacement is recorded, the plugin reconnects to it. Creation or reconnection can still fail, so uninterrupted events are not guaranteed. External subscriptions and subscriptions without a known creation time are not replaced preemptively.

When a local command is accepted and SSE is connected, the plugin retains its last status snapshot and updates it from device events; acceptance alone does not confirm the device state. A HomeKit read uses a recent event for the requested attribute even if the snapshot is older; otherwise it can request status if the snapshot is older than five seconds. When SSE is disconnected, the next read after a command refreshes status. Commands with uncertain outcomes are not automatically retried.

### Development dependencies

The plugin supports Node 22, 24 and 26. Development with ESLint 10 requires Node 22.13 or newer. CI tests Homebridge 1 and 2 on their supported Node versions, using the corresponding HAP implementation.
