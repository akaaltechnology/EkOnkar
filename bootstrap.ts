/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

// Imported first by index.tsx: switches saved data to the active family
// profile before any other module reads localStorage.
import { installProfileStorage } from "./utils/familyProfiles";

installProfileStorage();
