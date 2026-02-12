import { useEnforcementMonitor } from '../../hooks/useEnforcementMonitor';

/**
 * EnforcementMonitor Component.
 * Now purely a wrapper around the logic hook.
 * Returns null as it is headless.
 */
export const EnforcementMonitor: React.FC = () => {
    useEnforcementMonitor();
    return null;
};
