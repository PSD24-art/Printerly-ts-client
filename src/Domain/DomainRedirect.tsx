import { useEffect } from "react";

const DomainRedirect = () => {
  useEffect(() => {
    const oldDomain = "printerly-ts-client.onrender.com";

    if (window.location.hostname === oldDomain) {
      window.location.replace("https://printerly.in");
    }
  }, []);

  return null;
};

export default DomainRedirect;
