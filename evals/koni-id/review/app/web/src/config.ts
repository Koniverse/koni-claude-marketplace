const required = (name: string): string => {
  const value = process.env[name];
  if (!value) throw new Error(`${name} is not set.`);
  return value;
};

export const config = {
  origin: required('APP_ORIGIN'),
  databaseUrl: required('DATABASE_URL'),
  issuer: required('KONI_ID_ISSUER'),
  clientId: required('KONI_ID_CLIENT_ID'),
  clientSecret: required('KONI_ID_CLIENT_SECRET'),
};
