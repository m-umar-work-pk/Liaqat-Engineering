import api from '@/config/api';

export const moveToRecycleBin = async (collectionName, docId, docData, type, deletedByName, deletedByEmail) => {
  try {
    const { messages, ...rest } = docData || {};
    let dataToSave;
    if (type === 'conversation' && messages) {
      dataToSave = { ...rest, messages, messageCount: messages.length };
    } else {
      dataToSave = { ...rest, messageCount: messages?.length || 0 };
    }

    if (type === 'conversation' && rest.participantData) {
      const adminRoles = ['Admin', 'Super Admin', 'Manager'];
      const participants = Object.values(rest.participantData);
      const customers = participants.filter(p => !adminRoles.includes(p.role));
      dataToSave.name = rest.isGroup ? rest.groupName : (customers.map(p => p.name).join(', ') || 'Unknown');

      const emails = customers.map(p => p.email).filter(Boolean);
      dataToSave.email = emails.join(', ') || '';
      dataToSave.participantCount = rest.participants?.length || 0;
    }

    await api.addToRecycleBin({
      originalCollection: collectionName,
      originalId: docId,
      data: dataToSave,
      type,
      deletedByName: deletedByName || 'system',
      deletedByEmail: deletedByEmail || '',
      deletedAt: new Date().toISOString(),
    });
    return true;
  } catch (err) {
    console.error('moveToRecycleBin error:', err);
    return false;
  }
};
