/* 
* Context to support device specific interactions/apis:
* - security
* - fingerprinting
*/

import React, { createContext, useContext, useState } from 'react';
import FingerprintJS from '@fingerprintjs/fingerprintjs';

const DeviceContext = createContext<any>(undefined);
const fpPromise = FingerprintJS.load();

export const DeviceContextProvider = ({ children }: { children?: React.ReactNode }) => {

    const generateFingerprint = async () => {
        const fp = await fpPromise;
        const result = await fp.get();
        return result.visitorId;
    };

    return (
        <DeviceContext.Provider value={{ generateFingerprint }}>
            {children}
        </DeviceContext.Provider>
    );
}

export const useDeviceContext = () => {
    const context = useContext(DeviceContext);
    if (!context) {
        throw new Error('useDeviceContext must be used within a DeviceContextProvider');
    }
    return context;
};
