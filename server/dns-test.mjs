import dns from 'dns';
dns.setServers(['8.8.8.8', '8.8.4.4']);
dns.setDefaultResultOrder('ipv4first');

dns.lookup('cluster0.uge7zs5.mongodb.net', (err, addr) => {
  if (err) console.error('DNS lookup failed:', err.message);
  else console.log('DNS resolved:', addr);
});
dns.resolve4('cluster0.uge7zs5.mongodb.net', (err, addrs) => {
  if (err) console.error('DNS resolve4 failed:', err.message);
  else console.log('DNS resolve4:', addrs);
});
