import React, { createContext, useContext, useState, useRef, useEffect } from 'react';

const RegisterarContext = createContext<any>(undefined);

export const RegisterarContextProvider = ({ children }: { children?: React.ReactNode }) => {
    const _map = {};
    const getProp = (key) => {
        return _map[key];
    }
    const setProp = (key, value) => {
        _map[key] = value; 
    };
    return (
        <RegisterarContext.Provider value={{ getProp, setProp }}>
            {children}
        </RegisterarContext.Provider>
    );
}

export const useRegisterarContext = () => {
    const context = useContext(RegisterarContext);
    if (!context) {
        throw new Error('RegisterarContext must be used within a SessionContextProvider');
    }
    return context;
};
